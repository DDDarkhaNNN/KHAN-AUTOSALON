from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from typing import Any
from collections import defaultdict, deque
import json
import logging
import os
import random
import re
import uuid

from flask import Flask, jsonify, request, send_from_directory


BASE_DIR = Path(__file__).resolve().parent
BOOKINGS_FILE = BASE_DIR / "bookings.json"
CONTACT_FILE = BASE_DIR / "contact_messages.json"
LEADS_FILE = BASE_DIR / "leads.json"

DATA_LOCK = Lock()
PHONE_DIGITS_RE = re.compile(r"\D+")
CYRILLIC_RE = re.compile(r"[А-Яа-яЁё]")
LATIN_RE = re.compile(r"[A-Za-z]")
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "").strip()
ALLOWED_BOOKING_STATUS = {"pending", "confirmed", "cancelled", "completed"}
RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
CHAT_MEMORY: dict[str, deque[dict[str, str]]] = defaultdict(lambda: deque(maxlen=12))

RECOMMENDATION_CATALOG: list[dict[str, Any]] = [
    {"brand": "Toyota", "model": "Camry", "type": "sedan", "price": 30000, "seats": 5, "economy": 7.8, "power": 203},
    {"brand": "Hyundai", "model": "Tucson", "type": "suv", "price": 39500, "seats": 5, "economy": 8.2, "power": 186},
    {"brand": "Kia", "model": "K5", "type": "sedan", "price": 34000, "seats": 5, "economy": 7.1, "power": 150},
    {"brand": "Toyota", "model": "RAV4", "type": "suv", "price": 43000, "seats": 5, "economy": 6.3, "power": 222},
    {"brand": "BMW", "model": "5 Series", "type": "sedan", "price": 68000, "seats": 5, "economy": 7.9, "power": 248},
    {"brand": "Kia", "model": "Sorento", "type": "suv", "price": 42000, "seats": 7, "economy": 8.7, "power": 180},
]


app = Flask(__name__, static_folder=".", static_url_path="")
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0
app.config["JSON_AS_ASCII"] = False
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024  # 64 KB per request

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("khanauto-api")


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def json_error(message: str, status: int = 400) -> tuple[Any, int]:
    return jsonify({"error": message}), status


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


def _rate_limited(bucket: str, limit: int, window_seconds: int) -> bool:
    now = datetime.now(timezone.utc).timestamp()
    key = f"{bucket}:{_client_ip()}"
    q = RATE_BUCKETS[key]
    while q and (now - q[0]) > window_seconds:
        q.popleft()
    if len(q) >= limit:
        return True
    q.append(now)
    return False


def _require_same_origin() -> bool:
    # If Origin exists, it must match current host.
    origin = request.headers.get("Origin", "").strip()
    if not origin:
        return True
    host = request.host_url.rstrip("/")
    return origin.rstrip("/") == host


def _admin_authorized() -> bool:
    if not ADMIN_TOKEN:
        return True  # local/dev mode without token
    provided = request.headers.get("X-Admin-Token", "").strip()
    if provided:
        return provided == ADMIN_TOKEN
    auth = request.headers.get("Authorization", "").strip()
    if auth.lower().startswith("bearer "):
        return auth[7:].strip() == ADMIN_TOKEN
    return False


def _read_json_list(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            return [item for item in data if isinstance(item, dict)]
    except Exception:
        logger.exception("Failed to read JSON file: %s", path)
    return []


def _write_json_list(path: Path, items: list[dict[str, Any]]) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    tmp.replace(path)


def _normalize_booking(payload: dict[str, Any]) -> dict[str, str]:
    # Accept legacy and current frontend payloads.
    name = str(payload.get("name") or payload.get("customerName") or "").strip()
    phone = str(payload.get("phone") or payload.get("customerPhone") or "").strip()
    car = str(payload.get("car") or payload.get("carName") or "").strip()
    date = str(payload.get("date") or payload.get("bookingDate") or "").strip()

    normalized = {
        "id": str(payload.get("id") or uuid.uuid4().hex[:12]),
        "name": name,
        "phone": phone,
        "car": car,
        "date": date,
        "status": str(payload.get("status") or "pending"),
        "created": str(payload.get("created") or utc_now_iso()),
        "updated": str(payload.get("updated") or utc_now_iso()),
    }
    if normalized["status"] not in ALLOWED_BOOKING_STATUS:
        normalized["status"] = "pending"
    return normalized


def _validate_booking(booking: dict[str, str]) -> str | None:
    if len(booking["name"]) < 2:
        return "Name must contain at least 2 characters."

    phone_digits = PHONE_DIGITS_RE.sub("", booking["phone"])
    if len(phone_digits) < 10:
        return "Phone must contain at least 10 digits."

    if len(booking["car"]) < 2:
        return "Car is required."

    if not booking["date"]:
        return "Date is required."

    return None


def _normalize_contact(payload: dict[str, Any]) -> dict[str, str]:
    return {
        "id": str(payload.get("id") or uuid.uuid4().hex[:12]),
        "name": str(payload.get("name") or "").strip(),
        "email": str(payload.get("email") or "").strip(),
        "phone": str(payload.get("phone") or "").strip(),
        "subject": str(payload.get("subject") or "").strip(),
        "message": str(payload.get("message") or "").strip(),
        "sent": str(payload.get("sent") or utc_now_iso()),
    }


def _validate_contact(contact: dict[str, str]) -> str | None:
    if len(contact["name"]) < 2:
        return "Name must contain at least 2 characters."
    if "@" not in contact["email"] or "." not in contact["email"]:
        return "Email format is invalid."
    if len(PHONE_DIGITS_RE.sub("", contact["phone"])) < 10:
        return "Phone must contain at least 10 digits."
    if len(contact["subject"]) < 2:
        return "Subject is required."
    if len(contact["message"]) < 5:
        return "Message must contain at least 5 characters."
    return None


def _normalize_lead(payload: dict[str, Any]) -> dict[str, str]:
    return {
        "id": str(payload.get("id") or uuid.uuid4().hex[:12]),
        "source": str(payload.get("source") or "web").strip()[:40],
        "name": str(payload.get("name") or "").strip(),
        "phone": str(payload.get("phone") or "").strip(),
        "message": str(payload.get("message") or "").strip()[:2000],
        "created": str(payload.get("created") or utc_now_iso()),
    }


def _validate_lead(lead: dict[str, str]) -> str | None:
    if len(lead["name"]) < 2:
        return "Name must contain at least 2 characters."
    if len(PHONE_DIGITS_RE.sub("", lead["phone"])) < 10:
        return "Phone must contain at least 10 digits."
    return None


def _recommend_cars(payload: dict[str, Any]) -> list[dict[str, Any]]:
    budget = float(payload.get("budget") or 0)
    car_type = str(payload.get("type") or "any").strip().lower()
    seats = int(payload.get("seats") or 0)
    priority = str(payload.get("priority") or "balanced").strip().lower()

    def score(item: dict[str, Any]) -> float:
        s = 0.0
        if budget > 0:
            if item["price"] <= budget:
                s += 60
                # closer to budget -> slightly better
                s += max(0, 20 - abs(budget - item["price"]) / max(budget, 1) * 20)
            else:
                s -= min(30, (item["price"] - budget) / max(budget, 1) * 100)
        if car_type != "any" and item["type"] == car_type:
            s += 15
        if seats and item["seats"] >= seats:
            s += 10

        if priority == "economy":
            s += max(0, 12 - item["economy"])
        elif priority == "power":
            s += item["power"] / 25
        else:
            s += 6 - abs(item["economy"] - 8) / 2
            s += item["power"] / 80
        return s

    ranked = sorted(RECOMMENDATION_CATALOG, key=score, reverse=True)[:3]
    return ranked


def _bot_reply(prompt: str) -> str:
    text = prompt.lower()
    lang = _detect_lang(text)

    numbers = re.findall(r"\d+", text)
    if any(w in text for w in ("подбери", "recommend", "ұсын", "вариант", "варианты", "нұсқа")) and numbers:
        budget = float(numbers[0])
        if budget < 1000:
            budget *= 1000
        picks = _recommend_cars({"budget": budget, "type": "any", "priority": "balanced", "seats": 5})
        if lang == "kk":
            return "Сізге мына нұсқалар сәйкес келуі мүмкін: " + ", ".join(
                f"{x['brand']} {x['model']} ({int(x['price'])}$)" for x in picks
            )
        if lang == "en":
            return "These options may fit your request: " + ", ".join(
                f"{x['brand']} {x['model']} (${int(x['price'])})" for x in picks
            )
        return "Вам могут подойти варианты: " + ", ".join(
            f"{x['brand']} {x['model']} ({int(x['price'])}$)" for x in picks
        )

    replies = {
        "ru": {
            "greetings": [
                "Здравствуйте! Чем могу помочь?",
                "Добрый день! Слушаю вас.",
                "Привет! Какой у вас вопрос?",
            ],
            "pricing": [
                "Цены указаны в каталоге. Для точного предложения оставьте заявку, и менеджер свяжется с вами.",
                "Стоимость зависит от модели и комплектации. Можем помочь подобрать вариант под ваш бюджет.",
            ],
            "test_drive": [
                "Записаться на тест-драйв можно прямо в каталоге через форму заявки.",
                "Выберите авто в каталоге и нажмите кнопку записи на тест-драйв.",
            ],
            "contacts": [
                "Контакты и адрес указаны на странице «Контакты».",
                "Откройте страницу контактов — там телефон, адрес и форма обратной связи.",
            ],
            "credit": [
                "Мы предлагаем программы кредитования от партнерских банков.",
                "По кредиту и рассрочке лучше оставить заявку — подберем оптимальные условия.",
            ],
            "default": [
                "Спасибо за вопрос. Уточните, пожалуйста, модель или тему, и я помогу точнее.",
                "Могу помочь по ценам, тест-драйву, кредиту и наличию автомобилей.",
            ],
        },
        "kk": {
            "greetings": [
                "Сәлеметсіз бе! Қалай көмектесе аламын?",
                "Қайырлы күн! Сұрағыңызды тыңдап тұрмын.",
                "Сәлем! Қандай сұрағыңыз бар?",
            ],
            "pricing": [
                "Бағалар каталогта көрсетілген. Нақты ұсыныс үшін өтінім қалдырыңыз, менеджер хабарласады.",
                "Баға көлік үлгісі мен жинақтамасына байланысты. Бюджетіңізге сай нұсқаны бірге таңдай аламыз.",
            ],
            "test_drive": [
                "Сынақ жүргізуге каталогтағы өтінім формасы арқылы бірден жазыла аласыз.",
                "Каталогтан көлікті таңдап, сынақ жүргізуге жазылу батырмасын басыңыз.",
            ],
            "contacts": [
                "Байланыс деректері мен мекенжай «Байланыс» бетінде көрсетілген.",
                "«Байланыс» бетін ашыңыз — онда телефон, мекенжай және кері байланыс формасы бар.",
            ],
            "credit": [
                "Біз серіктес банктер арқылы несие бағдарламаларын ұсынамыз.",
                "Несие немесе бөліп төлеу үшін өтінім қалдырсаңыз, тиімді шарттарды ұсынамыз.",
            ],
            "default": [
                "Сұрағыңызға рақмет. Көлік үлгісін немесе тақырыпты нақтыласаңыз, дәлірек жауап беремін.",
                "Баға, сынақ жүргізу, несие және қолжетімділік бойынша көмектесе аламын.",
            ],
        },
        "en": {
            "greetings": [
                "Hello! How can I help you?",
                "Hi! What would you like to know?",
            ],
            "pricing": [
                "Prices are listed in the catalog. Leave a request for an exact offer.",
                "Pricing depends on model and trim. I can help you pick an option within your budget.",
            ],
            "test_drive": [
                "You can book a test drive directly from the catalog form.",
                "Pick a car in the catalog and click the test-drive button.",
            ],
            "contacts": [
                "Our contacts and address are available on the Contacts page.",
                "Open the Contacts page to see phone, address, and contact form.",
            ],
            "credit": [
                "We offer financing programs through partner banks.",
                "For credit/installments, leave a request and we will suggest suitable options.",
            ],
            "default": [
                "Thanks for your question. Share the model or topic and I will answer more precisely.",
                "I can help with pricing, test drives, financing, and availability.",
            ],
        },
    }

    by_lang = replies.get(lang, replies["ru"])
    keywords = {
        "greetings": (
            ("привет", "здравствуй", "добрый день", "сәлем", "қайырлы күн", "hello", "hi"),
        ),
        "pricing": (
            ("цена", "стоимость", "сколько стоит", "баға", "қанша тұрады", "price", "cost"),
        ),
        "test_drive": (
            ("тест-драйв", "сынақ", "test drive"),
        ),
        "contacts": (
            ("контакты", "адрес", "где вы", "байланыс", "мекенжай", "contact", "address"),
        ),
        "credit": (
            ("кредит", "рассрочк", "несие", "бөліп", "credit", "installment", "finance"),
        ),
    }

    if any(w in text for w in keywords["greetings"][0]):
        return random.choice(by_lang["greetings"])
    if any(w in text for w in keywords["pricing"][0]):
        return random.choice(by_lang["pricing"])
    if any(w in text for w in keywords["test_drive"][0]):
        return random.choice(by_lang["test_drive"])
    if any(w in text for w in keywords["contacts"][0]):
        return random.choice(by_lang["contacts"])
    if any(w in text for w in keywords["credit"][0]):
        return random.choice(by_lang["credit"])
    return random.choice(by_lang["default"])


def _detect_lang(text: str) -> str:
    # Kazakh-specific letters are a strong signal.
    if any(ch in text for ch in "әіңғүұқөһ"):
        return "kk"

    has_cyrillic = bool(CYRILLIC_RE.search(text))
    has_latin = bool(LATIN_RE.search(text))

    if has_cyrillic:
        # Heuristic for Kazakh common words.
        if any(w in text for w in ("сәлем", "көлік", "несие", "байланыс", "баға", "қалай")):
            return "kk"
        return "ru"

    if has_latin:
        return "en"

    return "ru"


# --- Smarter chat assistant ---
CHAT_CATALOG: list[dict[str, Any]] = [
    {"brand": "Toyota", "model": "Camry", "type": "sedan", "price": 30000, "seats": 5, "economy": 7.8, "power": 203},
    {"brand": "Toyota", "model": "RAV4", "type": "suv", "price": 43000, "seats": 5, "economy": 6.3, "power": 222},
    {"brand": "Toyota", "model": "Highlander", "type": "suv", "price": 15000, "seats": 7, "economy": 12.0, "power": 220},
    {"brand": "Hyundai", "model": "Santa Fe", "type": "suv", "price": 45000, "seats": 7, "economy": 6.1, "power": 199},
    {"brand": "Hyundai", "model": "Tucson", "type": "suv", "price": 39500, "seats": 5, "economy": 8.2, "power": 186},
    {"brand": "Kia", "model": "K5", "type": "sedan", "price": 34000, "seats": 5, "economy": 7.1, "power": 150},
    {"brand": "Kia", "model": "Sorento", "type": "suv", "price": 42000, "seats": 7, "economy": 8.7, "power": 180},
    {"brand": "Honda", "model": "Accord", "type": "sedan", "price": 28000, "seats": 5, "economy": 7.3, "power": 192},
    {"brand": "BMW", "model": "5 Series", "type": "sedan", "price": 68000, "seats": 5, "economy": 7.9, "power": 248},
    {"brand": "BMW", "model": "X5", "type": "suv", "price": 85000, "seats": 5, "economy": 9.2, "power": 335},
    {"brand": "Mercedes-Benz", "model": "E-Class", "type": "sedan", "price": 75000, "seats": 5, "economy": 8.0, "power": 255},
    {"brand": "Audi", "model": "Q7", "type": "suv", "price": 82000, "seats": 7, "economy": 10.5, "power": 335},
    {"brand": "Lexus", "model": "RX", "type": "suv", "price": 65000, "seats": 5, "economy": 9.0, "power": 295},
    {"brand": "Tesla", "model": "Model 3", "type": "sedan", "price": 48000, "seats": 5, "economy": 1.5, "power": 283},
    {"brand": "Porsche", "model": "Cayenne", "type": "suv", "price": 110000, "seats": 5, "economy": 11.2, "power": 335},
]

CYRILLIC_REAL_RE = re.compile(r"[\u0400-\u04FF]")
LATIN_REAL_RE = re.compile(r"[A-Za-z]")
KAZAKH_LETTERS_RE = re.compile(r"[әіңғүұқөһ]")


def _detect_lang_smart(text: str, lang_hint: str | None = None) -> str:
    if lang_hint in {"ru", "kk", "en"}:
        return lang_hint
    t = (text or "").lower()
    if KAZAKH_LETTERS_RE.search(t):
        return "kk"
    if CYRILLIC_REAL_RE.search(t):
        if any(w in t for w in ("сәлем", "көлік", "несие", "баға", "байланыс", "қалай", "ұсын")):
            return "kk"
        return "ru"
    if LATIN_REAL_RE.search(t):
        return "en"
    return "ru"


def _fmt_price_kzt(value: float, lang: str) -> str:
    amount = int(round(value))
    sep = " "
    return f"{amount:,}".replace(",", sep) + " ₸"


def _extract_budget(text: str) -> float | None:
    t = (text or "").lower().replace(" ", "")
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(млн|million|m)?", t)
    if not m:
        return None
    num = float(m.group(1).replace(",", "."))
    suffix = m.group(2) or ""
    if suffix in {"млн", "million", "m"}:
        num *= 1_000_000
    return num


def _score_item(item: dict[str, Any], budget: float | None, body_type: str | None, seats: int | None, priority: str) -> float:
    s = 0.0
    if budget:
        if item["price"] <= budget:
            s += 60
            s += max(0, 20 - abs(budget - item["price"]) / max(budget, 1) * 20)
        else:
            s -= min(35, (item["price"] - budget) / max(budget, 1) * 100)
    if body_type and body_type != "any" and item["type"] == body_type:
        s += 15
    if seats and item["seats"] >= seats:
        s += 8

    if priority == "economy":
        s += max(0, 14 - item["economy"]) * 2
    elif priority == "power":
        s += item["power"] / 18
    else:
        s += item["power"] / 45
        s += max(0, 10 - item["economy"])
    return s


def _recommend_from_catalog(budget: float | None = None, body_type: str | None = None, seats: int | None = None, priority: str = "balanced") -> list[dict[str, Any]]:
    ranked = sorted(
        CHAT_CATALOG,
        key=lambda x: _score_item(x, budget, body_type, seats, priority),
        reverse=True,
    )
    return ranked[:3]


def _find_models_in_text(text: str) -> list[dict[str, Any]]:
    t = (text or "").lower()
    found: list[tuple[int, dict[str, Any]]] = []
    for item in CHAT_CATALOG:
        full = f"{item['brand']} {item['model']}".lower()
        model = item["model"].lower()
        brand = item["brand"].lower()
        score = 0
        if full in t:
            score = 3
        elif len(model) >= 3 and model in t:
            score = 2
        elif brand in t:
            score = 1
        if score:
            found.append((score, item))
    found.sort(key=lambda x: x[0], reverse=True)
    result: list[dict[str, Any]] = []
    seen = set()
    for _, item in found:
        key = f"{item['brand']}:{item['model']}"
        if key in seen:
            continue
        seen.add(key)
        result.append(item)
    return result[:4]


def _contains_any(text: str, words: tuple[str, ...]) -> bool:
    t = (text or "").lower()
    return any(w in t for w in words)


def _reply_contacts(lang: str) -> str:
    if lang == "kk":
        return "Байланыс үшін: +7 700 123 45 67. Мекенжай: Алматы қ., Абылайхан к-сі 48. Жұмыс уақыты: 09:00–20:00."
    if lang == "en":
        return "Contact us at +7 700 123 45 67. Address: 48 Abylaikhan St, Almaty. Working hours: 09:00-20:00."
    return "Для связи: +7 700 123 45 67. Адрес: г. Алматы, ул. Абылайхана 48. Режим работы: 09:00–20:00."


def _reply_finance(lang: str, car: dict[str, Any] | None) -> str:
    if not car:
        if lang == "kk":
            return "Несие бойынша нақты есеп үшін көлік моделін жазыңыз. Мысалы: Toyota Camry."
        if lang == "en":
            return "For an accurate finance estimate, tell me the model. Example: Toyota Camry."
        return "Для точного расчета кредита напишите модель автомобиля. Например: Toyota Camry."

    down = car["price"] * 0.2
    loan = car["price"] - down
    annual_rate = 0.18
    monthly_rate = annual_rate / 12
    n = 36
    monthly = loan * (monthly_rate * (1 + monthly_rate) ** n) / (((1 + monthly_rate) ** n) - 1)
    if lang == "kk":
        return (
            f"{car['brand']} {car['model']} үшін болжамды төлем:\n"
            f"- Бастапқы жарна 20%: {_fmt_price_kzt(down, lang)}\n"
            f"- 36 айға ай сайын: {_fmt_price_kzt(monthly, lang)}\n"
            "Нақты шартты менеджер банк мақұлдауынан кейін есептейді."
        )
    if lang == "en":
        return (
            f"Estimated payment for {car['brand']} {car['model']}:\n"
            f"- Down payment 20%: {_fmt_price_kzt(down, lang)}\n"
            f"- Monthly for 36 months: {_fmt_price_kzt(monthly, lang)}\n"
            "Final terms depend on bank approval."
        )
    return (
        f"Примерный расчет для {car['brand']} {car['model']}:\n"
        f"- Первоначальный взнос 20%: {_fmt_price_kzt(down, lang)}\n"
        f"- Ежемесячно на 36 мес.: {_fmt_price_kzt(monthly, lang)}\n"
        "Точные условия зависят от одобрения банка."
    )


def _reply_model_info(lang: str, models: list[dict[str, Any]]) -> str:
    if not models:
        if lang == "kk":
            return "Қай модельді қараймыз? Мысалы: Camry, Tucson, Q7."
        if lang == "en":
            return "Which model should we check? Example: Camry, Tucson, Q7."
        return "Какую модель посмотрим? Например: Camry, Tucson, Q7."

    if len(models) == 1:
        car = models[0]
        if lang == "kk":
            return (
                f"{car['brand']} {car['model']}:\n"
                f"- Бағасы: {_fmt_price_kzt(car['price'], lang)}\n"
                f"- Түрі: {car['type'].upper()}, орын: {car['seats']}\n"
                f"- Қуаты: {car['power']} а.к., шығыны: {car['economy']} л/100км\n"
                "Қаласаңыз, тест-драйвқа жазып беремін."
            )
        if lang == "en":
            return (
                f"{car['brand']} {car['model']}:\n"
                f"- Price: {_fmt_price_kzt(car['price'], lang)}\n"
                f"- Type: {car['type'].upper()}, seats: {car['seats']}\n"
                f"- Power: {car['power']} hp, economy: {car['economy']} l/100km\n"
                "I can also help you book a test drive."
            )
        return (
            f"{car['brand']} {car['model']}:\n"
            f"- Цена: {_fmt_price_kzt(car['price'], lang)}\n"
            f"- Тип: {car['type'].upper()}, мест: {car['seats']}\n"
            f"- Мощность: {car['power']} л.с., расход: {car['economy']} л/100км\n"
            "Если хотите, помогу записаться на тест-драйв."
        )

    head = "Сравнение моделей:" if lang == "ru" else ("Модельдерді салыстыру:" if lang == "kk" else "Model comparison:")
    lines = [head]
    for car in models[:3]:
        lines.append(f"- {car['brand']} {car['model']}: {_fmt_price_kzt(car['price'], lang)}, {car['power']} hp, {car['economy']} l/100km")
    return "\n".join(lines)


def _bot_reply_smart(prompt: str, lang_hint: str | None = None, history: list[dict[str, str]] | None = None) -> str:
    text = (prompt or "").strip()
    if not text:
        return "..."

    lang = _detect_lang_smart(text, lang_hint)
    found_models = _find_models_in_text(text)
    budget = _extract_budget(text)

    # intent keywords
    is_greeting = _contains_any(text, ("привет", "здравствуйте", "сәлем", "қайырлы", "hello", "hi"))
    asks_contact = _contains_any(text, ("контакт", "адрес", "телефон", "байланыс", "мекенжай", "contact", "phone", "address"))
    asks_credit = _contains_any(text, ("кредит", "рассроч", "несие", "finance", "loan", "installment"))
    asks_compare = _contains_any(text, ("сравни", "салыстыр", "compare", "better", "лучше"))
    asks_recommend = _contains_any(text, ("подбери", "предлож", "ұсын", "рекоменд", "recommend", "choice", "вариант"))
    asks_price = _contains_any(text, ("цена", "стоимость", "сколько", "баға", "қанша", "price", "cost"))

    if is_greeting and not (asks_price or asks_credit or asks_contact or asks_recommend):
        if lang == "kk":
            return "Сәлеметсіз бе! Мен көлік, баға, несие, тест-драйв бойынша нақты көмектесе аламын. Қандай модель қызық?"
        if lang == "en":
            return "Hello! I can help with models, pricing, financing, and test drives. Which car are you interested in?"
        return "Здравствуйте! Я помогу по моделям, ценам, кредиту и тест-драйву. Какая модель вас интересует?"

    if asks_contact:
        return _reply_contacts(lang)

    if asks_credit:
        return _reply_finance(lang, found_models[0] if found_models else None)

    if asks_compare and found_models:
        return _reply_model_info(lang, found_models)

    if asks_recommend or budget is not None:
        picks = _recommend_from_catalog(budget=budget, priority="balanced")
        if lang == "kk":
            header = "Сізге мына нұсқалар сай болуы мүмкін:"
        elif lang == "en":
            header = "These options may fit your request:"
        else:
            header = "Вам могут подойти следующие варианты:"
        rows = [header]
        for car in picks:
            rows.append(f"- {car['brand']} {car['model']} — {_fmt_price_kzt(car['price'], lang)}")
        rows.append("Каталогта толық сипаттамасын аша аласыз." if lang != "en" else "You can open full specs in the catalog.")
        return "\n".join(rows)

    if asks_price and found_models:
        return _reply_model_info(lang, [found_models[0]])

    if found_models:
        return _reply_model_info(lang, found_models)

    if lang == "kk":
        return "Нақтылау үшін модель атауын немесе бюджетіңізді жазыңыз. Мысалы: Camry 20 000 000."
    if lang == "en":
        return "To be more precise, share a model or budget. Example: Camry 20,000,000."
    return "Чтобы ответить точнее, напишите модель или бюджет. Например: Camry 20 000 000."


@app.after_request
def add_no_cache_headers(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response


@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify(
        {
            "status": "ok",
            "service": "khanauto-api",
            "time": utc_now_iso(),
            "bookings_file": BOOKINGS_FILE.name,
        }
    )


@app.route("/api/bookings", methods=["GET"])
def api_get_bookings():
    with DATA_LOCK:
        rows = _read_json_list(BOOKINGS_FILE)
    bookings = [_normalize_booking(row) for row in rows]
    return jsonify(bookings)


@app.route("/api/bookings", methods=["POST"])
def api_post_booking():
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)
    if _rate_limited("bookings_post", limit=20, window_seconds=60):
        return json_error("Too many requests. Please retry later.", 429)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return json_error("Invalid JSON payload.")

    booking = _normalize_booking(data)
    validation_error = _validate_booking(booking)
    if validation_error:
        return json_error(validation_error)

    with DATA_LOCK:
        rows = _read_json_list(BOOKINGS_FILE)
        rows.append(booking)
        _write_json_list(BOOKINGS_FILE, rows)

    logger.info("Booking created: %s | %s | %s", booking["name"], booking["phone"], booking["car"])
    return jsonify({"status": "ok", "booking": booking}), 201


@app.route("/api/contact", methods=["POST"])
def api_post_contact():
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)
    if _rate_limited("contact_post", limit=20, window_seconds=60):
        return json_error("Too many requests. Please retry later.", 429)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return json_error("Invalid JSON payload.")

    message = _normalize_contact(data)
    validation_error = _validate_contact(message)
    if validation_error:
        return json_error(validation_error)

    with DATA_LOCK:
        rows = _read_json_list(CONTACT_FILE)
        rows.append(message)
        _write_json_list(CONTACT_FILE, rows)

    logger.info("Contact message saved from: %s <%s>", message["name"], message["email"])
    return jsonify({"status": "ok"}), 201


@app.route("/api/integrations/lead", methods=["POST"])
def api_post_lead():
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)
    if _rate_limited("lead_post", limit=25, window_seconds=60):
        return json_error("Too many requests. Please retry later.", 429)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return json_error("Invalid JSON payload.")

    lead = _normalize_lead(data)
    validation_error = _validate_lead(lead)
    if validation_error:
        return json_error(validation_error)

    with DATA_LOCK:
        rows = _read_json_list(LEADS_FILE)
        rows.append(lead)
        _write_json_list(LEADS_FILE, rows)

    logger.info("Lead captured: %s | %s | %s", lead["source"], lead["name"], lead["phone"])
    return jsonify({"status": "ok", "lead": lead}), 201


@app.route("/api/ai/recommend", methods=["POST"])
def api_ai_recommend():
    if _rate_limited("ai_recommend", limit=40, window_seconds=60):
        return json_error("Too many requests. Please retry later.", 429)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return json_error("Invalid JSON payload.")
    recommendations = _recommend_cars(data)
    return jsonify({"status": "ok", "recommendations": recommendations})


@app.route("/ask", methods=["POST"])
def ask_bot():
    if _rate_limited("ask_post", limit=30, window_seconds=60):
        return json_error("Too many chat requests. Please retry later.", 429)
    data = request.get_json(silent=True)
    prompt = ""
    lang_hint = None
    history: list[dict[str, str]] = []
    if isinstance(data, dict):
        prompt = str(data.get("prompt") or "").strip()
        lang_hint = str(data.get("lang") or "").strip().lower() or None
        raw_history = data.get("history")
        if isinstance(raw_history, list):
            for msg in raw_history[-10:]:
                if not isinstance(msg, dict):
                    continue
                role = str(msg.get("role") or "").strip().lower()
                content = str(msg.get("content") or "").strip()
                if role in {"user", "assistant"} and content:
                    history.append({"role": role, "content": content[:600]})
    if not prompt:
        return json_error("Prompt is required.")

    ip = _client_ip()
    if history:
        CHAT_MEMORY[ip].clear()
        for msg in history:
            CHAT_MEMORY[ip].append(msg)
    else:
        history = list(CHAT_MEMORY[ip])

    response_text = _bot_reply_smart(prompt, lang_hint=lang_hint, history=history)
    CHAT_MEMORY[ip].append({"role": "user", "content": prompt[:600]})
    CHAT_MEMORY[ip].append({"role": "assistant", "content": response_text[:600]})
    return jsonify({"response": response_text})


@app.route("/api/admin/bookings", methods=["GET"])
def api_admin_get_bookings():
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    with DATA_LOCK:
        rows = _read_json_list(BOOKINGS_FILE)
    bookings = [_normalize_booking(row) for row in rows]
    return jsonify(bookings)


@app.route("/api/admin/bookings/<booking_id>", methods=["PATCH"])
def api_admin_patch_booking(booking_id: str):
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return json_error("Invalid JSON payload.")
    status = str(data.get("status") or "").strip().lower()
    if status not in ALLOWED_BOOKING_STATUS:
        return json_error("Invalid status.")

    with DATA_LOCK:
        rows = [_normalize_booking(row) for row in _read_json_list(BOOKINGS_FILE)]
        for row in rows:
            if row["id"] == booking_id:
                row["status"] = status
                row["updated"] = utc_now_iso()
                _write_json_list(BOOKINGS_FILE, rows)
                return jsonify({"status": "ok", "booking": row})

    return json_error("Booking not found.", 404)


@app.route("/api/admin/bookings/<booking_id>", methods=["DELETE"])
def api_admin_delete_booking(booking_id: str):
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)

    with DATA_LOCK:
        rows = [_normalize_booking(row) for row in _read_json_list(BOOKINGS_FILE)]
        next_rows = [row for row in rows if row["id"] != booking_id]
        if len(next_rows) == len(rows):
            return json_error("Booking not found.", 404)
        _write_json_list(BOOKINGS_FILE, next_rows)

    return jsonify({"status": "ok"})


@app.route("/api/admin/contacts", methods=["GET"])
def api_admin_get_contacts():
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    with DATA_LOCK:
        rows = _read_json_list(CONTACT_FILE)
    contacts = [_normalize_contact(row) for row in rows]
    return jsonify(contacts)


@app.route("/api/admin/contacts/<contact_id>", methods=["DELETE"])
def api_admin_delete_contact(contact_id: str):
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)

    with DATA_LOCK:
        rows = [_normalize_contact(row) for row in _read_json_list(CONTACT_FILE)]
        next_rows = [row for row in rows if row["id"] != contact_id]
        if len(next_rows) == len(rows):
            return json_error("Contact not found.", 404)
        _write_json_list(CONTACT_FILE, next_rows)

    return jsonify({"status": "ok"})


@app.route("/api/admin/leads", methods=["GET"])
def api_admin_get_leads():
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    with DATA_LOCK:
        rows = _read_json_list(LEADS_FILE)
    leads = [_normalize_lead(row) for row in rows]
    return jsonify(leads)


@app.route("/api/admin/leads/<lead_id>", methods=["DELETE"])
def api_admin_delete_lead(lead_id: str):
    if not _admin_authorized():
        return json_error("Unauthorized.", 401)
    if not _require_same_origin():
        return json_error("Origin is not allowed.", 403)

    with DATA_LOCK:
        rows = [_normalize_lead(row) for row in _read_json_list(LEADS_FILE)]
        next_rows = [row for row in rows if row["id"] != lead_id]
        if len(next_rows) == len(rows):
            return json_error("Lead not found.", 404)
        _write_json_list(LEADS_FILE, next_rows)

    return jsonify({"status": "ok"})


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


@app.route("/<path:filename>")
def static_files(filename: str):
    # Serve SPA-like static pages and assets directly from project root.
    return send_from_directory(".", filename)


@app.errorhandler(404)
def not_found(_):
    return json_error("Not found.", 404)


@app.errorhandler(413)
def payload_too_large(_):
    return json_error("Payload too large.", 413)


@app.errorhandler(500)
def internal_error(err):
    logger.exception("Unhandled server error: %s", err)
    return json_error("Internal server error.", 500)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
