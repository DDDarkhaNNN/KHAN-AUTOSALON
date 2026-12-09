(function(){
  
  // ========== GOOGLE ANALYTICS ==========
  // GA ID will be configured when deploying
  // window.dataLayer = window.dataLayer || [];
  // function gtag(){dataLayer.push(arguments);}
  // gtag('js', new Date());
  // gtag('config', 'YOUR_GA_ID'); // Configure when deploying
  
  // ========== NOTIFICATION SYSTEM ==========
  function showNotification(message, type = 'success') {
    const notif = document.createElement('div');
    notif.style.cssText = `
      position:fixed; top:20px; right:20px; 
      background:${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#0066cc'};
      color:#fff; padding:16px 20px; border-radius:6px; 
      box-shadow:0 4px 12px rgba(0,0,0,0.15); z-index:9999;
      animation:slideIn 0.3s ease; max-width:300px; font-weight:500;
    `;
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => {
      notif.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notif.remove(), 300);
    }, 3000);
  }
  
  window.showNotification = showNotification;
  
  // ========== EMAIL NEWSLETTER ==========
  function initNewsletter() {
    // Wait for DOM to be ready, then find forms
    setTimeout(() => {
      const forms = document.querySelectorAll('[data-newsletter="form"]');
      if (forms.length === 0) {
        console.warn('No newsletter forms found');
        return;
      }
      
      forms.forEach(form => {
        // Remove old listeners if exists
        const newForm = form.cloneNode(true);
        form.parentNode?.replaceChild(newForm, form);
        
        newForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const emailInput = newForm.querySelector('[data-newsletter="email"]');
          const email = emailInput?.value?.trim();
          
          if (!email) {
            showNotification('Пожалуйста, введите email', 'error');
            return;
          }
          
          if (!email.includes('@')) {
            showNotification('Пожалуйста, введите корректный email', 'error');
            return;
          }
          
          try {
            const emails = JSON.parse(localStorage.getItem('newsletter_emails') || '[]');
            if (emails.includes(email)) {
              showNotification('Вы уже подписаны на рассылку', 'info');
              return;
            }
            
            emails.push(email);
            localStorage.setItem('newsletter_emails', JSON.stringify(emails));
            showNotification('✓ Спасибо! Вы подписались на рассылку', 'success');
            newForm.reset();
            emailInput?.focus();
          } catch (err) {
            console.error('Newsletter error:', err);
            showNotification('Ошибка при подписке', 'error');
          }
        });
      });
    }, 100);
  }
  
  // ========== LAZY LOADING ==========
  function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
            imageObserver.unobserve(img);
          }
        });
      });
      images.forEach(img => imageObserver.observe(img));
    }
  }
  
  window.initLazyLoading = initLazyLoading;

  function initScrollProgress() {
    let bar = document.getElementById('top-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'top-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }

    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const max = Math.max(1, (document.documentElement.scrollHeight - window.innerHeight));
      const progress = Math.min(1, Math.max(0, scrollTop / max));
      bar.style.transform = `scaleX(${progress})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function initScrollReveal() {
    const selectors = [
      '.section-head',
      '.card',
      '.review-quote',
      '.trust-card',
      '.stat-card',
      '.cta-strip',
      '.inventory-card',
      '.calculator-form',
      '.calculator-results',
      '.contact-info',
      '.contact-form-section'
    ];
    const nodes = Array.from(document.querySelectorAll(selectors.join(',')));
    if (!nodes.length) return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nodes.forEach((el) => el.classList.add('reveal-init'));
    if (reduced || !('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('reveal-in'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('reveal-in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    nodes.forEach((el) => observer.observe(el));
  }
  
  // ========== LOCALIZATION SYSTEM ==========
  const LANGUAGES = {
    ru: {
      nav_home: 'Главная',
      nav_cars: 'Каталог',
      nav_calculator: 'Калькулятор',
      nav_gallery: 'Галерея',
      nav_blog: 'Блог',
      nav_about: 'О нас',
      nav_contact: 'Контакты',
      nav_favorites: 'Избранное',
      nav_reviews: 'Отзывы',
      nav_videos: 'Видео',
      nav_profile: 'Профиль',
      hero_title: 'Ваш идеальный автомобиль здесь',
      hero_desc: 'KHAN AUTO — это качество, надежность и профессиональное обслуживание. Откройте для себя наш каталог и запишитесь на удобный тест-драйв.',
      btn_view_cars: 'Смотреть автомобили',
      btn_contact: 'Связаться с нами',
      feature_choice: 'Широкий выбор',
      feature_choice_desc: 'В нашем салоне представлен большой ассортимент седанов и внедорожников, подходящих для различных потребностей и предпочтений.',
      feature_terms: 'Выгодные условия',
      feature_terms_desc: 'Мы предлагаем конкурентные цены, специальные программы обмена и гибкие условия кредитования от наших партнеров-банков.',
      feature_drive: 'Тест-драйв',
      feature_drive_desc: 'Испытайте все достоинства выбранного автомобиля прямо сейчас. Запишитесь на тест-драйв в удобное для вас время.',
      home_badge: 'Почему выбирают нас',
      home_trust_title: 'Доверие клиентов и прозрачные условия',
      home_trust_desc: 'Мы сопровождаем клиента от подбора до сервисного обслуживания, обеспечивая комфортный и безопасный опыт покупки.',
      home_stat_years: 'опыта на рынке',
      home_stat_rating: 'средняя оценка',
      home_stat_clients: 'довольных клиентов',
      home_stat_support: 'поддержка клиентов',
      home_trust_card1_title: 'Проверенные автомобили',
      home_trust_card1_desc: 'Юридическая чистота, диагностика и прозрачная история.',
      home_trust_card2_title: 'Гибкие программы',
      home_trust_card2_desc: 'Кредит, trade‑in и индивидуальные условия финансирования.',
      home_trust_card3_title: 'Сервис после покупки',
      home_trust_card3_desc: 'Плановое обслуживание и помощь в любой ситуации.',
      home_trust_card4_title: 'Личный менеджер',
      home_trust_card4_desc: 'Поддержка на каждом этапе сделки.',
      home_reviews_title: 'Отзывы клиентов',
      home_reviews_desc: 'Реальные впечатления от покупки и обслуживания в KHAN AUTO.',
      home_review1_text: 'Сделка прошла быстро и прозрачно. Менеджер помог с подбором и оформлением кредита.',
      home_review1_name: 'Алия Нурлан — Toyota Camry',
      home_review2_text: 'Отличный сервис и внимание к деталям. Trade‑in оценили честно и быстро.',
      home_review2_name: 'Марат Сулеймен — Kia Sorento',
      home_review3_text: 'Большой выбор, удобный тест‑драйв и сопровождение после покупки.',
      home_review3_name: 'Иван Кузнецов — Honda Accord',
      home_cta_title: 'Запишитесь на тест‑драйв сегодня',
      home_cta_desc: 'Подберем автомобиль под ваш стиль вождения и бюджет.',
      home_cta_primary: 'Выбрать автомобиль',
      home_cta_secondary: 'Получить консультацию',
      
      catalog_title: 'Каталог автомобилей',
      search_placeholder: 'Поиск по марке и модели...',
      filter_label: 'Фильтр по типу кузова',
      filter_all: 'Все типы',
      filter_sedan: 'Седан',
      filter_suv: 'SUV',
      sort_default: 'Сортировка',
      sort_price_asc: 'Цена: по возрастанию',
      sort_price_desc: 'Цена: по убыванию',
      sort_year_desc: 'Год: новые',
      sort_year_asc: 'Год: старше',
      btn_booking: 'Запись на тест-драйв',
      form_name: 'Ваше имя',
      form_phone: 'Телефон',
      form_car: 'Автомобиль',
      form_date: 'Дата',
      btn_submit: 'Записаться',
      btn_reset: 'Очистить',
      form_required: '(обязательно)',
      my_bookings: 'Мои записи',
      no_bookings: 'Нет активных бронирований.',
      error_name: 'Пожалуйста, введите корректное имя (минимум 2 символа).',
      error_phone: 'Пожалуйста, введите корректный номер телефона.',
      error_date: 'Пожалуйста, выберите дату.',
      error_car: 'Пожалуйста, выберите автомобиль.',
      success_booking: 'Спасибо! Вы успешно записались на тест-драйв.',
      error_send: 'Ошибка: не удалось отправить данные на сервер.',
      form_fill_all: 'Пожалуйста, заполните все поля.',
      compare_title: 'Таблица сравнения',
      compare_brand: 'Бренд',
      compare_model: 'Модель',
      compare_price: 'Цена',
      compare_year: 'Год',
      compare_engine: 'Двигатель',
      compare_power: 'Мощность',
      compare_consumption: 'Расход',
      compare_transmission: 'Трансмиссия',
      compare_drive: 'Привод',
      spec_engine: 'Двигатель',
      spec_power: 'Мощность',
      spec_consumption: 'Расход',
      add_to_favorites: 'Добавить в избранное',
      share_whatsapp: 'Поделиться в WhatsApp',
      share_telegram: 'Поделиться в Telegram',
      
      admin_badge: 'Администрирование',
      admin_title: 'Панель управления',
      admin_subtitle: 'Просматривайте заявки, сортируйте по дате и выгружайте данные для отчетов.',
      admin_search: 'Поиск по имени, телефону или автомобилю...',
      admin_bookings: 'Заявки на тест-драйв',
      admin_col_name: 'Имя',
      admin_col_phone: 'Телефон',
      admin_col_car: 'Автомобиль',
      admin_col_date: 'Дата',
      btn_download: 'Скачать JSON',
      admin_total: 'Всего заявок',
      admin_popular: 'Ведущий автомобиль',
      admin_active_day: 'Активный день',
      admin_empty_title: 'Пока нет заявок',
      admin_empty_desc: 'Новые заявки появятся здесь после отправки формы на сайте.',
      
      chat_title: 'Чем мы можем помочь?',
      chat_placeholder: 'Введите вопрос...',
      chat_typing: 'Печатает',
      chat_greeting: 'Здравствуйте! Задайте ваш вопрос, и я постараюсь помочь.',
      chat_open_label: 'Открыть чат',
      chat_close_label: 'Закрыть чат',
      chat_input_label: 'Поле для ввода сообщения',
      chat_send_label: 'Отправить сообщение',
      chat_unavailable: 'Чат доступен при запуске сервера. Запустите: python server.py',
      
      btn_test_drive: 'Тест-драйв',
      btn_buy: 'Купить',
      btn_compare: 'Сравнить',
      btn_details: 'Подробнее',
      btn_compare_all: 'Сравнить все избранные',
      nav_favorites: 'Избранные',
      favorites_title: 'Мои избранные автомобили',
      favorites_empty: 'Вы еще не добавили автомобили в избранное. Кликните на 🤍 чтобы добавить!',
      favorites_remove: 'Удалить из избранного',
      price_from: 'От',
      price_to: 'До',
      price_filter: 'Цена',
      
      contact_title: 'Свяжитесь с нами',
      contact_subtitle: 'Мы всегда готовы помочь вам найти идеальный автомобиль',
      contact_info: 'Наша информация',
      contact_phone: 'Телефон:',
      contact_email: 'Email:',
      contact_address: 'Адрес:',
      contact_hours: 'Время работы:',
      contact_weekdays: 'Пн-Пт:',
      contact_saturday: 'Сб:',
      contact_sunday: 'Вс:',
      contact_form_title: 'Отправить сообщение',
      contact_subject: 'Тема:',
      contact_subject_purchase: 'Вопрос о покупке',
      contact_subject_test_drive: 'Записать тест-драйв',
      contact_subject_trade_in: 'Trade-In обмен',
      contact_subject_financing: 'Кредитование',
      contact_subject_other: 'Другое',
      contact_send: 'Отправить',
      contact_location: 'Как нас найти',
      form_email: 'Email:',
      contact_success: 'Спасибо! Ваше сообщение отправлено. Мы скоро свяжемся с вами.',
      contact_subject_placeholder: '-- Выберите тему --',
      contact_placeholder_name: 'Введите ваше имя',
      contact_placeholder_phone: '+7 (XXX) XXX-XX-XX',
      contact_placeholder_email: 'your@email.com',
      contact_placeholder_message: 'Опишите ваш запрос...',
      
      calc_title: 'Калькулятор кредита',
      calc_subtitle: 'Рассчитайте ежемесячный платеж для вашего автомобиля',
      calc_car_price: 'Стоимость автомобиля (₸):',
      calc_currency: 'Тенге',
      calc_down_payment: 'Первоначальный взнос (%):',
      calc_percent: 'Процент:',
      calc_loan_amount: 'Сумма кредита (₸):',
      calc_interest_rate: 'Процентная ставка (%) в год:',
      calc_loan_term: 'Срок кредита (месяцев):',
      calc_results: 'Результаты расчета',
      calc_monthly_payment: 'Ежемесячный платеж:',
      calc_interest_paid: 'Общая сумма процентов:',
      calc_total_pay: 'Итого к выплате:',
      calc_apply: 'Подать заявку на кредит',
      calc_schedule: 'График платежей (первые 3 месяца)',
      calc_month: 'Месяц',
      calc_payment: 'Платеж',
      calc_principal: 'Основная сумма',
      calc_interest: 'Проценты',
      calc_balance: 'Остаток',
      calc_term_12: '12 месяцев',
      calc_term_24: '24 месяца',
      calc_term_36: '36 месяцев',
      calc_term_48: '48 месяцев',
      calc_term_60: '60 месяцев',
      calc_apply_success: 'Спасибо! Ваша заявка на кредит принята. Менеджер свяжется с вами в течение 24 часов.',
      
      reviews_title: 'Отзывы наших клиентов',
      reviews_subtitle: 'Прочитайте, что говорят наши клиенты о качестве и обслуживании',
      review_add: 'Оставить отзыв',
      review_car: 'Автомобиль:',
      review_name: 'Ваше имя:',
      review_rating: 'Оценка:',
      review_text: 'Ваш отзыв:',
      review_submit: 'Отправить отзыв',
      reviews_list: 'Все отзывы',
      reviews_empty: 'Отзывов пока нет. Будьте первым!',
      review_rating_display: '5 из 5 звезд',
      review_rating_of: 'из 5 звезд',
      review_rating_display: '5 из 5 звезд',
      review_rating_of: 'из 5 звезд',
      
      gallery_title: 'Галерея автомобилей',
      gallery_subtitle: 'Посмотрите фото и видео наших автомобилей в высоком качестве',
      gallery_select_car: 'Выберите автомобиль:',
      gallery_empty: 'Фотографий нет',
      gallery_prev: '← Предыдущее',
      gallery_next: 'Следующее →',
      
      blog_title: 'Блог KHAN AUTO',
      blog_subtitle: 'Полезные советы и новости из мира автомобилей',
      blog_read_more: 'Читать далее',
      blog_published: 'Опубликовано',
      blog_author: 'Автор',
      blog_category: 'Категория',
      
      videos_title: 'Видео туры по автомобилям',
      videos_subtitle: 'Посмотрите детальные видео туры по нашим автомобилям',
      
      profile_title: 'Личный профиль',
      profile_test_drives: 'Тест-драйв',
      profile_favorites: 'Избранные',
      profile_edit: 'Редактировать',
      profile_download: 'Скачать данные',
      profile_clear: 'Очистить данные',
      profile_bookings: 'Мои бронирования',
      profile_my_favorites: 'Мои избранные',
      profile_my_reviews: 'Мои отзывы',
      profile_no_bookings: 'У вас нет бронирований',
      profile_no_favorites: 'Вы не добавили избранные автомобили',
      profile_no_reviews: 'Вы не написали отзывов',
      status_pending: 'В ожидании',
      status_completed: 'Завершено',
      status_cancelled: 'Отменено',
      profile_guest: 'Гость',
      profile_prompt_name: 'Введите ваше имя:',
      profile_clear_confirm: 'Вы уверены? Все данные будут удалены.',
      profile_go_catalog: 'Перейти в каталог',
      
      newsletter_title: 'Подпишитесь на рассылку',
      newsletter_subtitle: 'Получайте новости о скидках и новых автомобилях',
      newsletter_placeholder: 'Введите ваш email',
      newsletter_subscribe: 'Подписаться',
      ai_badge: 'AI-\u043f\u043e\u0434\u0431\u043e\u0440',
      ai_title: '\u041f\u043e\u0434\u0431\u043e\u0440 \u0430\u0432\u0442\u043e\u043c\u043e\u0431\u0438\u043b\u044f \u0437\u0430 30 \u0441\u0435\u043a\u0443\u043d\u0434',
      ai_desc: '\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0431\u044e\u0434\u0436\u0435\u0442 \u0438 \u043f\u0440\u0438\u043e\u0440\u0438\u0442\u0435\u0442, \u0430 \u0441\u0438\u0441\u0442\u0435\u043c\u0430 \u043f\u0440\u0435\u0434\u043b\u043e\u0436\u0438\u0442 3 \u043b\u0443\u0447\u0448\u0438\u0445 \u0432\u0430\u0440\u0438\u0430\u043d\u0442\u0430.',
      ai_budget: '\u0411\u044e\u0434\u0436\u0435\u0442 (\u20b8)',
      ai_type: '\u0422\u0438\u043f \u043a\u0443\u0437\u043e\u0432\u0430',
      ai_type_any: '\u041b\u044e\u0431\u043e\u0439',
      ai_type_sedan: '\u0421\u0435\u0434\u0430\u043d',
      ai_type_suv: 'SUV',
      ai_seats: '\u041c\u0435\u0441\u0442',
      ai_seats_any: '\u041d\u0435 \u0432\u0430\u0436\u043d\u043e',
      ai_priority: '\u041f\u0440\u0438\u043e\u0440\u0438\u0442\u0435\u0442',
      ai_priority_balanced: '\u0411\u0430\u043b\u0430\u043d\u0441',
      ai_priority_economy: '\u042d\u043a\u043e\u043d\u043e\u043c\u0438\u0447\u043d\u043e\u0441\u0442\u044c',
      ai_priority_power: '\u041c\u043e\u0449\u043d\u043e\u0441\u0442\u044c',
      ai_submit: '\u041f\u043e\u0434\u043e\u0431\u0440\u0430\u0442\u044c \u0432\u0430\u0440\u0438\u0430\u043d\u0442\u044b',
      ai_no_results: '\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e. \u041f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0438\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u043f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b.',
      ai_match_label: '\u0421\u043e\u0432\u043f\u0430\u0434\u0435\u043d\u0438\u0435',
      ai_price_label: '\u0426\u0435\u043d\u0430',
      ai_seats_label: '\u043c\u0435\u0441\u0442',
      ai_engine_label: '\u0414\u0432\u0438\u0433\u0430\u0442\u0435\u043b\u044c',
      ai_power_label: '\u041c\u043e\u0449\u043d\u043e\u0441\u0442\u044c',
      ai_open_catalog: '\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0432 \u043a\u0430\u0442\u0430\u043b\u043e\u0433\u0435',
      ai_cta_whatsapp: 'WhatsApp',
      ai_cta_telegram: 'Telegram',
      ai_cta_call: '\u041f\u043e\u0437\u0432\u043e\u043d\u0438\u0442\u044c',

      about_title: 'О KHAN AUTO',
      about_intro: 'KHAN AUTO — официальный автодилер в Казахстане. Мы помогаем выбрать, купить и обслуживать автомобиль с прозрачными условиями, профессиональной экспертизой и гарантией качества.',
      about_card1_title: 'Подбор и консультации',
      about_card1_desc: 'Подбираем модели под ваш бюджет и стиль вождения, объясняем комплектации и помогаем сравнить варианты.',
      about_card2_title: 'Кредит и trade‑in',
      about_card2_desc: 'Гибкие финансовые программы, обмен автомобиля и полное сопровождение на каждом этапе сделки.',
      about_card3_title: 'Сервис и поддержка',
      about_card3_desc: 'Плановое обслуживание, рекомендации и поддержка после покупки. Мы на связи, когда вам нужно.',
      about_trust_title: 'Почему нам доверяют',
      about_trust_item1_title: 'Прозрачные условия',
      about_trust_item1_desc: 'без скрытых платежей',
      about_trust_item2_title: 'Экспертная команда',
      about_trust_item2_desc: 'опыт в подборе и оценке авто',
      about_trust_item3_title: 'Официальные гарантии',
      about_trust_item3_desc: 'поддержка брендов и сервисов',
      about_trust_item4_title: 'Удобные процессы',
      about_trust_item4_desc: 'быстрое оформление и документы',
      about_values_title: 'Наши ценности',
      about_values_desc: 'Честность, забота о клиенте и качественный сервис. Мы строим долгосрочные отношения и стремимся сделать покупку автомобиля комфортной и безопасной.',
      
      footer_copyright: '© 2025 KHAN AUTO. Все права защищены.',
      
      footer: '© 2025 KHAN AUTO — Все права защищены.',
    },
    kk: {
      nav_home: 'Басты бет',
      nav_cars: 'Көліктер',
      nav_calculator: 'Калькулятор',
      nav_about: 'Біз туралы',
      nav_contact: 'Байланыс',
      nav_gallery: 'Суреттер',
      nav_blog: 'Жаңалықтар',
      nav_reviews: 'Пікірлер',
      nav_videos: 'Бейнелер',
      nav_profile: 'Жеке кабинет',
      hero_title: 'Сіздің арманыңыздағы көлік осында',
      hero_desc: 'KHAN AUTO — бұл сапа, сенімділік және жоғары деңгейлі қызмет көрсету. Біздің модельдер қатарымен танысып, сынақ жүргізуге жазылыңыз.',
      btn_view_cars: 'Көліктерді көру',
      btn_contact: 'Бізбен хабарласу',
      feature_choice: 'Кең таңдау',
      feature_choice_desc: 'Біздің салонда әртүрлі қажеттіліктер мен талғамдарға сай келетін седандар мен жол талғамайтын көліктердің кең ауқымы ұсынылған.',
      feature_terms: 'Тиімді шарттар',
      feature_terms_desc: 'Біз әрбір клиентке ыңғайлы болу үшін бәсекеге қабілетті бағаларды, сауда-саттық бағдарламаларын және несиелеудің икемді шарттарын ұсынамыз.',
      feature_drive: 'Сынақ жүргізу',
      feature_drive_desc: 'Сатып алмас бұрын таңдалған көліктің барлық артықшылықтарын сезіну үшін ыңғайлы уақытта сынақ жүргізуге жазылыңыз.',
      home_badge: 'Неге бізді таңдайды',
      home_trust_title: 'Клиент сенімі және ашық шарттар',
      home_trust_desc: 'Клиентті таңдаудан бастап қызмет көрсетуге дейін толық сүйемелдейміз.',
      home_stat_years: 'нарықтағы тәжірибе',
      home_stat_rating: 'орташа рейтинг',
      home_stat_clients: 'қанағаттанған клиент',
      home_stat_support: 'қолдау қызметі',
      home_trust_card1_title: 'Тексерілген көліктер',
      home_trust_card1_desc: 'Заңды тазалық, диагностика және ашық тарих.',
      home_trust_card2_title: 'Икемді бағдарламалар',
      home_trust_card2_desc: 'Несие, ескі көлікті өткізу және жеке қаржыландыру шарттары.',
      home_trust_card3_title: 'Сатып алғаннан кейінгі қызмет',
      home_trust_card3_desc: 'Жоспарлы қызмет көрсету және кез келген көмек.',
      home_trust_card4_title: 'Жеке менеджер',
      home_trust_card4_desc: 'Мәміленің әр кезеңінде қолдау.',
      home_reviews_title: 'Клиент пікірлері',
      home_reviews_desc: 'KHAN AUTO қызметі туралы нақты әсерлер.',
      home_review1_text: 'Мәміле тез әрі ашық өтті. Менеджер несие рәсімдеуге көмектесті.',
      home_review1_name: 'Алия Нурлан — Toyota Camry',
      home_review2_text: 'Тамаша қызмет және ұқыптылық. Ескі көлікті өткізу әділ бағаланды.',
      home_review2_name: 'Марат Сулеймен — Kia Sorento',
      home_review3_text: 'Үлкен таңдау, ыңғайлы сынақ жүргізу және қолдау.',
      home_review3_name: 'Иван Кузнецов — Honda Accord',
      home_cta_title: 'Бүгін тест‑драйвқа жазылыңыз',
      home_cta_desc: 'Жүргізу стиліңіз бен бюджетіңізге сай көлік табамыз.',
      home_cta_primary: 'Көлік таңдау',
      home_cta_secondary: 'Кеңес алу',
      
      catalog_title: 'Көлік каталогы',
      search_placeholder: 'Іздеу...',
      filter_label: 'Түрі бойынша сүзгі',
      filter_all: 'Барлығы',
      filter_sedan: 'Седан',
      filter_suv: 'Жол талғамайтын',
      sort_default: 'Сұрыптау',
      sort_price_asc: 'Бағасы: өсу ретімен',
      sort_price_desc: 'Бағасы: кему ретімен',
      sort_year_desc: 'Жылы: жаңасы',
      sort_year_asc: 'Жылы: ескісі',
      btn_booking: 'Сынақ жүргізуге жазылу',
      form_name: 'Аты-жөні',
      form_phone: 'Телефон',
      form_car: 'Көлік',
      form_date: 'Күні',
      btn_submit: 'Жіберу',
      btn_reset: 'Тазалау',
      form_required: '(міндетті)',
      my_bookings: 'Тіркелген сынақ жүргізулер',
      no_bookings: 'Тіркелген сынақ жүргізулер жоқ.',
      error_name: 'Өтінеміз, дұрыс аты-жөнін енгізіңіз (ең кемінде 2 символ).',
      error_phone: 'Өтінеміз, дұрыс телефон нөмірін енгізіңіз.',
      error_date: 'Өтінеміз, күнді таңдаңыз.',
      error_car: 'Өтінеміз, көлікті таңдаңыз.',
      success_booking: 'Рахмет! Сіз сынақ жүргізуге сәтті жазылдыңыз.',
      error_send: 'Қате: серверге деректер жібере алмады.',
      form_fill_all: 'Барлық жолдарды толтырыңыз.',
      compare_title: 'Салыстыру кестесі',
      compare_brand: 'Марка',
      compare_model: 'Үлгі',
      compare_price: 'Бағасы',
      compare_year: 'Жылы',
      compare_engine: 'Қозғалтқыш',
      compare_power: 'Қуаты',
      compare_consumption: 'Шығын',
      compare_transmission: 'Беріліс қорабы',
      compare_drive: 'Жетек',
      spec_engine: 'Қозғалтқыш',
      spec_power: 'Қуаты',
      spec_consumption: 'Шығын',
      add_to_favorites: 'Таңдаулыларға қосу',
      share_whatsapp: 'WhatsApp арқылы бөлісу',
      share_telegram: 'Telegram арқылы бөлісу',
      
      admin_badge: 'Әкімшілендіру',
      admin_title: 'Басқару панелі',
      admin_subtitle: 'Өтінімдерді қарап, күн бойынша сұрыптап, есепке жүктей аласыз.',
      admin_search: 'Аты-жөні, телефоны немесе көлігі бойынша іздеу...',
      admin_bookings: 'Сынақ жүргізуге жазылғандар',
      admin_col_name: 'Аты-жөні',
      admin_col_phone: 'Телефон',
      admin_col_car: 'Көлік',
      admin_col_date: 'Күні',
      btn_download: 'JSON файлын жүктеу',
      admin_total: 'Жалпы тапсырыстар',
      admin_popular: 'Ең танымал көлік',
      admin_active_day: 'Ең белсенді күн',
      admin_empty_title: 'Әзірше өтінім жоқ',
      admin_empty_desc: 'Өтінімдер сайттағы форма жіберілгеннен кейін осында пайда болады.',
      
      chat_title: 'Қалай көмектесе аламыз?',
      chat_placeholder: 'Сұрағыңызды енгізіңіз...',
      chat_typing: 'Жазуда',
      chat_greeting: 'Сәлеметсіз бе! Сұрағыңызды қойыңыз, көмектесуге тырысамын.',
      chat_open_label: 'Чатты ашу',
      chat_close_label: 'Чатты жабу',
      chat_input_label: 'Хабарлама енгізу өрісі',
      chat_send_label: 'Хабарлама жіберу',
      chat_unavailable: 'Чат тек сервер іске қосылғанда қолжетімді. Іске қосыңыз: python server.py',
      
      btn_test_drive: 'Сынақ жүргізу',
      btn_buy: 'Сатып алу',
      btn_compare: 'Салыстыру',
      btn_details: 'Толығырақ',
      btn_compare_all: 'Барлығын салыстыру',
      nav_favorites: 'Таңдаулылар',
      favorites_title: 'Менің таңдаулы көліктерім',
      favorites_empty: 'Сіз әлі таңдаулыға көлік қоспадыңыз. Қосу үшін 🤍 басыңыз!',
      favorites_remove: 'Таңдаулылардан алып тастау',
      price_from: 'Бастап',
      price_to: 'Дейін',
      price_filter: 'Бағасы',
      
      contact_title: 'Бізбен хабарласыңыз',
      contact_subtitle: 'Біз әрқашан сізге мінсіз көлікті табуға көмектесуге дайынбыз',
      contact_info: 'Біздің ақпарат',
      contact_phone: 'Телефон:',
      contact_email: 'Электрондық пошта:',
      contact_address: 'Мекен-жайы:',
      contact_hours: 'Жұмыс істеу уақыты:',
      contact_weekdays: 'Дс-Жм:',
      contact_saturday: 'Сб:',
      contact_sunday: 'Жк:',
      contact_form_title: 'Хабарлама жіберу',
      contact_subject: 'Тақырыбы:',
      contact_subject_purchase: 'Сатып алу туралы сұрақ',
      contact_subject_test_drive: 'Сынақ жүргізуге жазылу',
      contact_subject_trade_in: 'Ескі көлікті өткізу',
      contact_subject_financing: 'Қаржыландыру',
      contact_subject_other: 'Басқасы',
      contact_send: 'Жіберу',
      contact_location: 'Бізді қалай табуға болады',
      form_email: 'Электрондық пошта:',
      contact_success: 'Рахмет! Сіздің хабарламаңыз жіберілді. Біз жақын арада сізге хабарласамыз.',
      contact_subject_placeholder: '-- Тақырыпты таңдаңыз --',
      contact_placeholder_name: 'Атыңызды енгізіңіз',
      contact_placeholder_phone: '+7 (XXX) XXX-XX-XX',
      contact_placeholder_email: 'name@example.com',
      contact_placeholder_message: 'Сұрағыңызды сипаттаңыз...',
      
      calc_title: 'Несие калькуляторы',
      calc_subtitle: 'Өз көлігіңіз үшін ай сайынғы төлемді есептеңіз',
      calc_car_price: 'Көліктің құны (₸):',
      calc_currency: 'Теңге',
      calc_down_payment: 'Бастапқы төлем (%):',
      calc_percent: 'Пайыз:',
      calc_loan_amount: 'Несие сомасы (₸):',
      calc_interest_rate: 'Жылдық пайыздық мөлшер (%):',
      calc_loan_term: 'Несие мерзімі (айлар):',
      calc_results: 'Есептеу нәтижелері',
      calc_monthly_payment: 'Ай сайынғы төлем:',
      calc_interest_paid: 'Төлеген пайыздардың жалпы сомасы:',
      calc_total_pay: 'Жалпы төлем:',
      calc_apply: 'Несие үшін өтінім беру',
      calc_schedule: 'Төлем кестесі (бірінші 3 ай)',
      calc_month: 'Ай',
      calc_payment: 'Төлем',
      calc_principal: 'Негіз сомасы',
      calc_interest: 'Пайыздар',
      calc_balance: 'Қалдық',
      calc_term_12: '12 ай',
      calc_term_24: '24 ай',
      calc_term_36: '36 ай',
      calc_term_48: '48 ай',
      calc_term_60: '60 ай',
      calc_apply_success: 'Рахмет! Несиеге өтінім қабылданды. Менеджер 24 сағат ішінде хабарласады.',
      reviews_title: 'Клиенттеріміздің пікірлері',
      reviews_subtitle: 'Сапа мен қызмет көрсету туралы клиенттердің пікірін оқыңыз',
      review_add: 'Пікір қалдыру',
      review_car: 'Көлік:',
      review_name: 'Сіздің атыңыз:',
      review_rating: 'Бағалау:',
      review_text: 'Сіздің пікіріңіз:',
      review_submit: 'Пікір жіберу',
      reviews_list: 'Барлық пікірлер',
      reviews_empty: 'Пікірлер әлі жоқ. Бірінші болыңыз!',
      review_rating_display: '5/5 жұлдыз',
      review_rating_of: '5 жұлдыздан',
      
      gallery_title: 'Көліктер галереясы',
      gallery_subtitle: 'Біздің көліктердің фото және бейнелерін жоғары сапада қарап шығыңыз',
      gallery_select_car: 'Көлікті таңдаңыз:',
      gallery_empty: 'Фотосуреттер жоқ',
      gallery_prev: '← Алдыңғы',
      gallery_next: 'Келесі →',
      
      blog_title: 'KHAN AUTO блогы',
      blog_subtitle: 'Көліктер туралы пайдалы кеңестер мен жаңалықтар',
      blog_read_more: 'Толығырақ оқу',
      blog_published: 'Жарияланды',
      blog_author: 'Автор',
      blog_category: 'Санат',
      
      calc_balance: 'Қалдық',
      profile_no_reviews: 'Сіз пікір қалдырмадыңыз',
      profile_bookings_empty: 'Сізде брондау жазбалары жоқ',
      status_pending: 'Күту күйінде',
      status_completed: 'Аяқталды',
      status_cancelled: 'Бас тартылды',
      profile_guest: 'Қонақ',
      profile_prompt_name: 'Атыңызды енгізіңіз:',
      profile_clear_confirm: 'Сіз сенімдісіз бе? Барлық деректер өшіріледі.',
      profile_go_catalog: 'Көліктер бөліміне өту',
      
      newsletter_title: 'Жаңалықтарға жазылыңыз',
      newsletter_subtitle: 'Жеңілдіктер мен жаңа көліктер туралы жаңалық алыңыз',
      newsletter_placeholder: 'Электрондық поштаны енгізіңіз',
      newsletter_subscribe: 'Жазылу',
      ai_badge: 'AI \u0456\u0440\u0456\u043a\u0442\u0435\u0443',
      ai_title: '\u041a\u04e9\u043b\u0456\u043a\u0442\u0456 30 \u0441\u0435\u043a\u0443\u043d\u0434\u0442\u0430 \u0456\u0440\u0456\u043a\u0442\u0435\u0443',
      ai_desc: '\u0411\u044e\u0434\u0436\u0435\u0442 \u043f\u0435\u043d \u0431\u0430\u0441\u044b\u043c\u0434\u044b\u049b\u0442\u044b \u043a\u04e9\u0440\u0441\u0435\u0442\u0456\u04a3\u0456\u0437, \u0436\u04af\u0439\u0435 \u0435\u04a3 \u0436\u0430\u049b\u0441\u044b 3 \u043d\u04b1\u0441\u049b\u0430\u043d\u044b \u04b1\u0441\u044b\u043d\u0430\u0434\u044b.',
      ai_budget: '\u0411\u044e\u0434\u0436\u0435\u0442 (\u20b8)',
      ai_type: '\u041a\u0443\u0437\u043e\u0432 \u0442\u04af\u0440\u0456',
      ai_type_any: '\u041a\u0435\u0437 \u043a\u0435\u043b\u0433\u0435\u043d\u0456',
      ai_type_sedan: '\u0421\u0435\u0434\u0430\u043d',
      ai_type_suv: 'SUV',
      ai_seats: '\u041e\u0440\u044b\u043d \u0441\u0430\u043d\u044b',
      ai_seats_any: '\u041c\u0430\u04a3\u044b\u0437\u0434\u044b \u0435\u043c\u0435\u0441',
      ai_priority: '\u0411\u0430\u0441\u044b\u043c\u0434\u044b\u049b',
      ai_priority_balanced: '\u0422\u0435\u04a3\u0433\u0435\u0440\u0456\u043c',
      ai_priority_economy: '\u04ae\u043d\u0435\u043c\u0434\u0456\u043b\u0456\u043a',
      ai_priority_power: '\u049a\u0443\u0430\u0442',
      ai_submit: '\u041d\u04b1\u0441\u049b\u0430\u043b\u0430\u0440\u0434\u044b \u04b1\u0441\u044b\u043d\u0443',
      ai_no_results: '\u0415\u0448\u0442\u0435\u04a3\u0435 \u0442\u0430\u0431\u044b\u043b\u043c\u0430\u0434\u044b. \u041f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u043b\u0435\u0440\u0434\u0456 \u04e9\u0437\u0433\u0435\u0440\u0442\u0456\u043f \u043a\u04e9\u0440\u0456\u04a3\u0456\u0437.',
      ai_match_label: '\u0421\u04d9\u0439\u043a\u0435\u0441\u0442\u0456\u043a',
      ai_price_label: '\u0411\u0430\u0493\u0430\u0441\u044b',
      ai_seats_label: '\u043e\u0440\u044b\u043d',
      ai_engine_label: '\u049a\u043e\u0437\u0493\u0430\u043b\u0442\u049b\u044b\u0448',
      ai_power_label: '\u049a\u0443\u0430\u0442\u044b',
      ai_open_catalog: '\u041a\u0430\u0442\u0430\u043b\u043e\u0433\u0442\u0430\u043d \u043a\u04e9\u0440\u0443',
      ai_cta_whatsapp: 'WhatsApp',
      ai_cta_telegram: 'Telegram',
      ai_cta_call: '\u049a\u043e\u04a3\u044b\u0440\u0430\u0443 \u0448\u0430\u043b\u0443',

      about_title: 'KHAN AUTO туралы',
      about_intro: 'KHAN AUTO — Қазақстандағы ресми автодилер. Біз көлікті таңдауға, сатып алуға және қызмет көрсетуге ашық шарттармен, кәсіби сараптамамен және сапа кепілдігімен көмектесеміз.',
      about_card1_title: 'Таңдау және кеңес беру',
      about_card1_desc: 'Сіздің бюджетіңізге және жүргізу стиліңізге сай үлгілерді таңдап, жинақтамаларын түсіндіріп, нұсқаларды салыстыруға көмектесеміз.',
      about_card2_title: 'Несие және ескі көлікті өткізу',
      about_card2_desc: 'Икемді қаржылық бағдарламалар, көлік айырбастау және мәміленің әр кезеңінде толық сүйемелдеу.',
      about_card3_title: 'Қызмет көрсету және қолдау',
      about_card3_desc: 'Жоспарлы қызмет көрсету, пайдалы кеңестер және сатып алғаннан кейінгі қолдау. Қажет кезде әрқашан байланыстамыз.',
      about_trust_title: 'Неге бізге сенеді',
      about_trust_item1_title: 'Ашық шарттар',
      about_trust_item1_desc: 'жасырын төлемдерсіз',
      about_trust_item2_title: 'Сарапшы команда',
      about_trust_item2_desc: 'көлікті таңдау және бағалаудағы тәжірибе',
      about_trust_item3_title: 'Ресми кепілдіктер',
      about_trust_item3_desc: 'брендтер мен сервистердің қолдауы',
      about_trust_item4_title: 'Ыңғайлы процестер',
      about_trust_item4_desc: 'жылдам рәсімдеу және құжаттар',
      about_values_title: 'Біздің құндылықтар',
      about_values_desc: 'Адалдық, клиентке қамқорлық және сапалы қызмет. Біз ұзақ мерзімді қарым-қатынас құрып, көлік сатып алу процесін барынша жайлы әрі қауіпсіз етуге ұмтыламыз.',
      
      footer_copyright: '© 2025 KHAN AUTO. Барлық құқықтар қорғалған.',
      
      footer: '© 2025 KHAN AUTO — Барлық құқықтар қорғалған.',
    }
  };

  let currentLanguage = localStorage.getItem('lang') || 'ru';

  // ========== FAVORITES SYSTEM ==========
  let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

  function toggleFavorite(carId) {
    if (favorites.includes(carId)) {
      favorites = favorites.filter(id => id !== carId);
    } else {
      favorites.push(carId);
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    updateFavoriteButtons();
  }

  function isFavorite(carId) {
    return favorites.includes(carId);
  }

  function updateFavoriteButtons() {
    document.querySelectorAll('.favorite-btn').forEach(btn => {
      const carId = +btn.dataset.id;
      if (isFavorite(carId)) {
        btn.classList.add('active');
        btn.innerHTML = '❤️';
      } else {
        btn.classList.remove('active');
        btn.innerHTML = '🤍';
      }
    });
  }

  window.toggleFavorite = toggleFavorite;
  window.updateFavoriteButtons = updateFavoriteButtons;

  function t(key) {
    return LANGUAGES[currentLanguage][key] || LANGUAGES['ru'][key] || key;
  }
  window.t = t;

  function setLanguage(lang) {
    if (LANGUAGES[lang]) {
      currentLanguage = lang;
      localStorage.setItem('lang', lang);
      updateLanguageUI();
      window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }));
      // Re-initialize features after language change
      setTimeout(() => {
        initNewsletter();
        initLazyLoading();
      }, 50);
    }
  }

  window.setLanguage = setLanguage;
  window.currentLanguage = currentLanguage;
  
  const INVENTORY = [
    {id:17,type:'suv',brand:'Toyota',model:'Highlander',price:15000,img:'https://s.auto.drom.ru/img5/catalog/photos/fullsize/toyota/highlander/toyota_highlander_220487.jpg',
      specs: {
        engine: '3.0L V6', power: '220 л.с.', consumption: '12.0 л/100км', year: 2002, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:1,type:'sedan',brand:'Toyota',model:'Camry',price:30000,img:'https://aurum-motors.ru/wp-content/uploads/elementor/thumbs/Toyota-Camry-qnsmdy3pi7uh8bzrpcwm31lld6sulrlpr9t36kzfr4.jpg',
      specs: {
        engine: '2.5L', power: '203 л.с.', consumption: '7.8 л/100км', year: 2024, transmission: 'Автомат', drive: 'Передний'
      }},
    {id:2,type:'suv',brand:'Hyundai',model:'Santa Fe',price:45000,img:'https://bex-auto.com/storage/products/-Dw1GngEb.jpg',
      specs: {
        engine: '2.2L Diesel', power: '199 л.с.', consumption: '6.1 л/100км', year: 2023, transmission: 'Робот', drive: 'Полный'
      }},
    {id:3,type:'sedan',brand:'Honda',model:'Accord',price:28000,img:'https://s.auto.drom.ru/i24285/c/photos/fullsize/honda/accord/honda_accord_1159101.jpg',
      specs: {
        engine: '1.5L Turbo', power: '192 л.с.', consumption: '7.3 л/100км', year: 2023, transmission: 'Вариатор', drive: 'Передний'
      }},
    {id:4,type:'suv',brand:'Kia',model:'Sorento',price:42000,img:'https://www.avtogermes.ru/images/marks/kia/sorento/iv-restajling/colors/_2/kia-sorento-iv-restajling-seryj-metallik.8c3f020911d41356f0ee1d888c25f0c2.png',
      specs: {
        engine: '2.5L', power: '180 л.с.', consumption: '8.7 л/100км', year: 2024, transmission: 'Автомат', drive: 'Полный'
      }}
    ,
    {id:5,type:'suv',brand:'BMW',model:'X5',price:85000,img:'https://mystrongad.com/BMW/2024/X5/2025-BMW-X5-Silver.webp',
      specs: {
        engine: '3.0L', power: '335 л.с.', consumption: '9.2 л/100км', year: 2024, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:6,type:'sedan',brand:'Mercedes-Benz',model:'E-Class',price:75000,img:'https://images.hgmsites.net/lrg/2023-mercedes-benz-e-class-amg-e-53-4matic-sedan-angular-front-exterior-view_100881685_l.jpg',
      specs: {
        engine: '2.0L Turbo', power: '255 л.с.', consumption: '8.0 л/100км', year: 2023, transmission: 'Автомат', drive: 'Задний'
      }},
    {id:7,type:'suv',brand:'Audi',model:'Q7',price:82000,img:'https://cdn.wheel-size.com/thumbs/1d/2b/1d2b6d78b2748220dc7923f9febd5cb1.jpg',
      specs: {
        engine: '3.0L V6', power: '335 л.с.', consumption: '10.5 л/100км', year: 2023, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:8,type:'suv',brand:'Lexus',model:'RX',price:65000,img:'https://a3381f52-5e9a-4db6-babe-4d7b4a71b25f.selcdn.net/media/common/model_gallery_preview_large/tradeins.space/uploads/photo/11739036/957ad26af98cc95a81d9b2158926cfe2.png?v239',
      specs: {
        engine: '3.5L V6', power: '295 л.с.', consumption: '9.0 л/100км', year: 2022, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:9,type:'suv',brand:'Ford',model:'Explorer',price:55000,img:'https://autopremiumgroup.ru/m/_versions/catalog/autos/2022/ford_explorer_2022_vnedorozhnik_5dv/st_line/black4_image_series.jpg',
      specs: {
        engine: '2.3L EcoBoost', power: '300 л.с.', consumption: '9.8 л/100км', year: 2022, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:10,type:'suv',brand:'Chevrolet',model:'Tahoe',price:78000,img:'https://www.major-chevrolet.ru/images/models/model_image/crop_black_cherniy.jpg',
      specs: {
        engine: '5.3L V8', power: '355 л.с.', consumption: '12.5 л/100км', year: 2023, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:11,type:'sedan',brand:'Volkswagen',model:'Passat',price:32000,img:'https://s3.amazonaws.com/cka-dash/212-1121-VG274/model1.png',
      specs: {
        engine: '2.0L TSI', power: '174 л.с.', consumption: '7.5 л/100км', year: 2022, transmission: 'Автомат', drive: 'Передний'
      }},
    {id:12,type:'sedan',brand:'Mazda',model:'6',price:29000,img:'https://imagecdnsa.zigwheels.ae/large/gallery/color/25/250/mazda-6-sedan-color-429727.jpg',
      specs: {
        engine: '2.5L', power: '187 л.с.', consumption: '8.1 л/100км'
      }},
    {id:13,type:'suv',brand:'Nissan',model:'Patrol',price:92000,img:'https://optimumcarrental.ae/wp-content/uploads/2024/03/Nissan-Petrol-2023-Car-Rental-In-Dubai.png',
      specs: {
        engine: '5.6L V8', power: '400 л.с.', consumption: '14.5 л/100км', year: 2023, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:14,type:'sedan',brand:'Tesla',model:'Model 3',price:48000,img:'https://s.auto.drom.ru/i24285/c/photos/fullsize/tesla/model_3/tesla_model_3_1157527.jpg',
      specs: {
        engine: 'Electric', power: '283 л.с.', consumption: '15 кВтч/100км', year: 2024, transmission: 'Редуктор', drive: 'Задний'
      }},
    {id:15,type:'suv',brand:'Porsche',model:'Cayenne',price:110000,img:'https://d2ivfcfbdvj3sm.cloudfront.net/Od7DeZB5sShXhCmP/54271/stills_0640_png/MY2024/54271/54271_st0640_116.webp?c=172&p=164&m=1&o=png&s=WJmNaMFNxTfP_fQwhCsHcy',
      specs: {
        engine: '3.0L Turbo V6', power: '335 л.с.', consumption: '11.2 л/100км', year: 2024, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:16,type:'sedan',brand:'BMW',model:'5 Series',price:68000,img:'https://mkt-vehicleimages-prd.autotradercdn.ca/photos/chrome/Expanded/White/2023BMC070017/2023BMC07001701.jpg',
      specs: {
        engine: '2.0L Turbo', power: '248 л.с.', consumption: '7.9 л/100км', year: 2023, transmission: 'Автомат', drive: 'Полный'
      }}
    ,
    {id:18,type:'sedan',brand:'Kia',model:'K5',price:34000,img:'https://cdn.kia.ru/master-data/overviews//EXS4/20222022/Prestige/UD/1.png',
      specs: {
        engine: '2.0L', power: '150 л.с.', consumption: '7.1 л/100км', year: 2024, transmission: 'Автомат', drive: 'Передний'
      }},
    {id:19,type:'suv',brand:'Hyundai',model:'Tucson',price:39500,img:'https://i.infocar.ua/img/models/4334.jpg',
      specs: {
        engine: '2.0L', power: '186 л.с.', consumption: '8.2 л/100км', year: 2024, transmission: 'Автомат', drive: 'Полный'
      }},
    {id:20,type:'sedan',brand:'Skoda',model:'Superb',price:41000,img:'https://avcdn.av.by/cargeneration/0000/0025/1532.jpeg',
      specs: {
        engine: '2.0L TSI', power: '220 л.с.', consumption: '7.4 л/100км', year: 2023, transmission: 'Робот', drive: 'Передний'
      }},
    {id:21,type:'suv',brand:'Toyota',model:'RAV4',price:43000,img:'https://api2.ma.ru/images/models/toyota/rav4noviy/28659/28659_medium.jpg',
      specs: {
        engine: '2.5L Hybrid', power: '222 л.с.', consumption: '6.3 л/100км', year: 2024, transmission: 'e-CVT', drive: 'Полный'
      }}
  ]

  function qs(sel){return document.querySelector(sel)}
  function qsa(sel){return document.querySelectorAll(sel)}

  // --- ГЛОБАЛЬНОЕ СОСТОЯНИЕ ---
  let currentPage = 1;
  const itemsPerPage = 8;
  let comparisonList = [];
  let adminBookings = [];
  let adminSort = { key: 'date', order: 'desc' };

  function formatPrice(n){
    const locale = currentLanguage === 'kk' ? 'kk-KZ' : 'ru-RU';
    return n.toLocaleString(locale) + ' ₸';
  }

  function updateInventorySchema(items) {
    const schemaEl = qs('#inventory-schema');
    if (!schemaEl) return;
    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "itemListElement": items.map((it, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@type": "Product",
          "name": `${it.brand} ${it.model}`,
          "image": it.img,
          "brand": it.brand,
          "offers": {
            "@type": "Offer",
            "price": it.price,
            "priceCurrency": "KZT",
            "availability": "https://schema.org/InStock"
          }
        }
      }))
    };
    schemaEl.textContent = JSON.stringify(itemList);
  }

  function renderInventory(){
    const container = qs('#inventory'); if(!container) return;
    
    const filter = qs('#filter-type')?.value ?? 'all';
    const searchTerm = qs('#search-input')?.value.toLowerCase().trim() ?? '';
    const priceMin = +qs('#price-min')?.value ?? 10000;
    const priceMax = +qs('#price-max')?.value ?? 120000;
    const sortBy = qs('#sort-by')?.value ?? 'default';

    // 1. Фильтрация
    let items = INVENTORY.filter(i => {
      const typeMatch = filter === 'all' || i.type === filter;
      const searchMatch = searchTerm === '' || (i.brand + ' ' + i.model).toLowerCase().includes(searchTerm);
      const priceMatch = i.price >= priceMin && i.price <= priceMax;
      return typeMatch && searchMatch && priceMatch;
    });

    // 2. Сортировка
    if (sortBy === 'price-asc') items.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') items.sort((a, b) => b.price - a.price);
    if (sortBy === 'year-asc') items.sort((a, b) => (a.specs.year || 0) - (b.specs.year || 0));
    if (sortBy === 'year-desc') items.sort((a, b) => (b.specs.year || 0) - (a.specs.year || 0));

    // 3. Структурированные данные
    updateInventorySchema(items);

    // 4. Пагинация
    const totalItems = items.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const paginatedItems = items.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    container.innerHTML = '';

    paginatedItems.forEach(it => {
      const card = document.createElement('article'); card.className='card inventory-card'; card.dataset.id = it.id;
      const isFav = favorites.includes(it.id);
      const shareText = currentLanguage === 'kk'
        ? `${it.brand} ${it.model} - ${formatPrice(it.price)}. KHAN AUTO сайтынан көлік таңдаңыз: https://khanauto.kz`
        : `${it.brand} ${it.model} - ${formatPrice(it.price)}. Купите автомобиль у KHAN AUTO: https://khanauto.kz`;
      const shareWhatsApp = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      const shareTelegram = `https://t.me/share/url?url=https://khanauto.kz&text=${encodeURIComponent(shareText)}`;
      
      card.innerHTML = `<div class="card-image-wrapper">
                          <img src="${it.img}" alt="${it.brand} ${it.model}" loading="lazy" onerror="this.onerror=null;this.src='assets/img/car-sedan.svg';this.style.objectFit='contain';">
                          <button class="favorite-btn ${isFav ? 'active' : ''}" data-id="${it.id}" onclick="event.stopPropagation(); toggleFavorite(${it.id}); updateFavoriteButtons();" title="${t('add_to_favorites')}">${isFav ? '❤️' : '🤍'}</button>
                        </div>
                        <div class="inventory-card-body">
                        <h3>${it.brand} ${it.model}</h3>
                        <ul class="specs">
                          <li><strong>${t('spec_engine')}:</strong> ${it.specs.engine}</li>
                          <li><strong>${t('spec_power')}:</strong> ${it.specs.power}</li>
                          <li><strong>${t('spec_consumption')}:</strong> ${it.specs.consumption}</li>
                        </ul>
                        <p><strong>${formatPrice(it.price)}</strong></p>
                        <div style="display:flex;gap:8px;margin:12px 0;justify-content:center">
                          <a href="${shareWhatsApp}" target="_blank" class="icon-btn" title="${t('share_whatsapp')}" style="font-size:16px">💬</a>
                          <a href="${shareTelegram}" target="_blank" class="icon-btn" title="${t('share_telegram')}" style="font-size:16px">✈️</a>
                        </div>
                        <div class="card-actions">
                          <button class="icon-btn" data-id="${it.id}" data-action="compare" title="${t('btn_compare')}">⚖️</button>
                          <button class="btn" data-id="${it.id}" data-action="book" data-i18n="btn_test_drive">Тест-драйв</button>
                          <button class="btn ghost" data-id="${it.id}" data-action="buy" data-i18n="btn_buy">Купить</button>
                        </div>
                        </div>`;
      container.appendChild(card);
    });

    renderPagination(totalPages);
    populateSelect();
  }

  function renderPagination(totalPages) {
    const container = qs('#pagination-container'); if(!container) return;
    container.innerHTML = '';
    if (totalPages <= 1) return;

    for (let i = 1; i <= totalPages; i++) {
      const btn = document.createElement('button');
      btn.textContent = i;
      if (i === currentPage) btn.classList.add('active');
      btn.addEventListener('click', () => {
        currentPage = i;
        renderInventory();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      container.appendChild(btn);
    }
  }

  function populateSelect(){
    const sel = qs('#car-select'); if(!sel) return;
    sel.innerHTML = '';
    INVENTORY.forEach(it => {
      const opt = document.createElement('option'); opt.value=it.id; opt.textContent=`${it.brand} ${it.model} — ${formatPrice(it.price)}`;
      sel.appendChild(opt);
    });
  }

  // --- API Integration ---
  // Check if the site is running on a server (like Flask) or as a local file.
  const isApiAvailable = window.location.protocol.startsWith('http');

  async function loadBookings() {
    if (!isApiAvailable) {
      return JSON.parse(localStorage.getItem('bookings_v2') || '[]');
    }
    try {
      const response = await fetch('/api/bookings');
      if (!response.ok) return [];
      return await response.json();
    } catch (e) {
      console.error("API is not available. Falling back to local storage.", e);
      return JSON.parse(localStorage.getItem('bookings_v2') || '[]');
    }
  }

  async function saveBooking(booking) {
    if (!isApiAvailable) {
      const bookings = await loadBookings();
      bookings.push(booking);
      localStorage.setItem('bookings_v2', JSON.stringify(bookings));
      return { ok: true };
    }
    try {
      return await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
    } catch (e) {
      console.error('Error saving booking:', e);
      const bookings = await loadBookings();
      bookings.push(booking);
      localStorage.setItem('bookings_v2', JSON.stringify(bookings));
      return { ok: true };
    }
  }

  async function captureLead(payload) {
    if (!isApiAvailable) return;
    try {
      await fetch('/api/integrations/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (_err) {
      // Silent fail: lead capture must not break UX.
    }
  }

  async function fetchAiRecommendations(criteria) {
    if (isApiAvailable) {
      try {
        const res = await fetch('/api/ai/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(criteria)
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.recommendations) && data.recommendations.length) {
            return data.recommendations;
          }
        }
      } catch (_err) {}
    }

    // Local fallback scoring.
    const budget = +criteria.budget || 0;
    const type = String(criteria.type || 'any');
    const seats = +criteria.seats || 0;
    const priority = String(criteria.priority || 'balanced');

    const scored = INVENTORY.map((car) => {
      let score = 0;
      const year = +(car.specs?.year || 2020);
      const power = +(String(car.specs?.power || '').replace(/[^\d]/g, '') || 0);
      const economy = +(String(car.specs?.consumption || '').replace(',', '.').replace(/[^\d.]/g, '') || 10);

      if (budget > 0 && car.price <= budget) score += 60;
      if (budget > 0 && car.price > budget) score -= Math.min(30, (car.price - budget) / budget * 100);
      if (type !== 'any' && car.type === type) score += 15;
      if (seats > 0 && (car.type === 'suv' ? 7 : 5) >= seats) score += 10;

      if (priority === 'economy') score += Math.max(0, 12 - economy) * 2;
      if (priority === 'power') score += power / 15;
      if (priority === 'balanced') score += (power / 40) + (year >= 2023 ? 8 : 3);

      return { ...car, seats: car.type === 'suv' ? 7 : 5, economy, power, score: Math.round(score) };
    });

    return scored.sort((a, b) => b.score - a.score).slice(0, 3);
  }

  function renderAiResults(items) {
    const container = qs('#ai-advisor-results');
    if (!container) return;
    if (!items.length) {
      container.innerHTML = `<article class="card ai-result-card"><p class="muted">${t('ai_no_results')}</p></article>`;
      return;
    }

    container.innerHTML = items.map((it) => `
      <article class="card ai-result-card">
        <span class="ai-score">${t('ai_match_label')} ${Math.max(1, Math.min(99, Math.round(it.score || 50)))}%</span>
        <h3>${it.brand} ${it.model}</h3>
        <p class="muted">${t('ai_price_label')}: <strong>${formatPrice(it.price)}</strong> · ${it.type.toUpperCase()} · ${it.seats || 5} ${t('ai_seats_label')}</p>
        <p class="muted">${t('ai_engine_label')}: ${it.engine || it.specs?.engine || '-'} · ${t('ai_power_label')}: ${it.power || it.specs?.power || '-'}</p>
        <div class="card-actions">
          <a class="btn" href="inventory.html">${t('ai_open_catalog')}</a>
        </div>
      </article>
    `).join('');
  }
  function initAiAdvisor() {
    const form = qs('#ai-advisor-form');
    if (!form) return;
    const budget = qs('#ai-budget');
    const type = qs('#ai-type');
    const seats = qs('#ai-seats');
    const priority = qs('#ai-priority');

    const run = async () => {
      const criteria = {
        budget: +budget?.value || 0,
        type: type?.value || 'any',
        seats: +seats?.value || 0,
        priority: priority?.value || 'balanced'
      };
      const results = await fetchAiRecommendations(criteria);
      renderAiResults(results);
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await run();
      await captureLead({
        source: 'ai_advisor',
        name: 'AI Visitor',
        phone: '+70000000000',
        message: `budget=${budget?.value}; type=${type?.value}; seats=${seats?.value}; priority=${priority?.value}`
      });
    });

    run();
  }

  function initIntegrationCtas() {
    const wa = qs('#cta-whatsapp');
    const tg = qs('#cta-telegram');
    const call = qs('#cta-call');
    if (!wa || !tg || !call) return;

    const message = encodeURIComponent('Здравствуйте! Хочу консультацию по выбору автомобиля.');
    wa.href = `https://wa.me/77001234567?text=${message}`;
    tg.href = `https://t.me/share/url?url=https://khanauto.kz&text=${message}`;

    [wa, tg, call].forEach((el) => {
      el.addEventListener('click', () => {
        captureLead({
          source: 'integration_cta',
          name: 'CTA Visitor',
          phone: '+70000000000',
          message: `clicked=${el.id}`
        });
      });
    });
  }
  // --- End of API Integration ---

  async function renderBookings(){
    const el = qs('#bookings-list'); if(!el) return;
    const list = await loadBookings();
    if(list.length===0){ el.innerHTML=`<p class="muted" style="text-align:center;">${t('no_bookings')}</p>`; return; }
    el.innerHTML = `<h3>${t('my_bookings')}</h3>`;
    list.forEach(b => {
      const d = document.createElement('div'); d.className='card'; d.style.marginTop='8px';
      d.innerHTML = `<strong>${b.name}</strong> | ${b.phone} | ${b.car} | ${b.date}`;
      el.appendChild(d);
    });
  }

  function handleCardActions(e) {
    const button = e.target.closest('button[data-action]');
    const card = e.target.closest('.card');
    if (!card) return;

    const carId = +card.dataset.id;
    const car = INVENTORY.find(c => c.id === carId);
    if (!car) return;

    // Если кликнули на кнопку внутри карточки
    if (button) {
      e.stopPropagation();
      const action = button.dataset.action;

      if (action === 'book') {
        const select = qs('#car-select');
        if (select) {
          select.value = carId;
          qs('#booking-form').scrollIntoView({ behavior: 'smooth' });
          qs('#name')?.focus();
        }
      } else if (action === 'buy') {
        alert(`Запрос на покупку: ${car.brand} ${car.model}`);
      } else if (action === 'compare') {
        addToComparison(carId);
      }
    } else {
      // Если кликнули на саму карточку
      showModal(car);
    }
  }

  function showModal(car) {
    const modal = qs('#car-modal');
    const body = qs('#modal-body');
    if (!modal || !body) return;

    body.innerHTML = `
      <img src="${car.img}" alt="${car.brand} ${car.model}" onerror="this.onerror=null;this.src='assets/img/car-sedan.svg';this.style.objectFit='contain';">
      <h2>${car.brand} ${car.model} (${car.specs.year})</h2>
      <ul class="specs">
        <li><strong>Двигатель:</strong> ${car.specs.engine}</li>
        <li><strong>Мощность:</strong> ${car.specs.power}</li>
        <li><strong>Расход:</strong> ${car.specs.consumption}</li>
        <li><strong>Трансмиссия:</strong> ${car.specs.transmission}</li>
        <li><strong>Привод:</strong> ${car.specs.drive}</li>
      </ul>
      <h3>${formatPrice(car.price)}</h3>
      <div class="card-actions" style="margin-top: 24px;">
        <button class="btn" data-id="${car.id}" data-action="book">Тест-драйв</button>
        <button class="btn ghost" data-id="${car.id}" data-action="buy">Сатып алу</button>
      </div>
    `;
    modal.style.display = 'flex';
  }

  function closeModal() {
    const modal = qs('#car-modal');
    if (modal) modal.style.display = 'none';
  }

  function addToComparison(carId) {
    if (comparisonList.includes(carId)) return;
    if (comparisonList.length >= 4) {
      alert('Ең көбі 4 автомобильді салыстыруға болады.');
      return;
    }
    comparisonList.push(carId);
    renderComparison();
  }

  function removeFromComparison(carId) {
    comparisonList = comparisonList.filter(id => id !== carId);
    renderComparison();
  }

  function renderComparison() {
    const section = qs('#comparison-section');
    if (!section) return;

    if (comparisonList.length === 0) {
      section.style.display = 'none';
      return;
    }

    const carsToCompare = comparisonList.map(id => INVENTORY.find(c => c.id === id));
    const specsToCompare = ['brand', 'model', 'price', 'year', 'engine', 'power', 'consumption', 'transmission', 'drive'];
    const specLabels = { brand: 'Бренд', model: 'Модель', price: 'Бағасы', year: 'Жылы', engine: 'Қозғалтқыш', power: 'Қуаты', consumption: 'Шығын', transmission: 'Трансмиссия', drive: 'Жетел' };

    let tableHTML = `<h3>Салыстыру кестесі</h3><div class="comparison-table-container"><table class="comparison-table"><thead><tr><th>Сипаттама</th>`;
    carsToCompare.forEach(car => {
      tableHTML += `<th>${car.brand} ${car.model} <button class="remove icon-btn" data-id="${car.id}">&times;</button></th>`;
    });
    tableHTML += `</tr></thead><tbody>`;

    specsToCompare.forEach(spec => {
      tableHTML += `<tr><td class="spec-label">${specLabels[spec] || spec}</td>`;
      carsToCompare.forEach(car => {
        let value = car[spec] ?? car.specs[spec] ?? '---';
        if (spec === 'price') value = formatPrice(value);
        tableHTML += `<td>${value}</td>`;
      });
      tableHTML += `</tr>`;
    });

    tableHTML += `</tbody></table></div>`;
    section.innerHTML = tableHTML;
    section.style.display = 'block';

    qsa('.comparison-table .remove').forEach(btn => {
      btn.addEventListener('click', () => removeFromComparison(+btn.dataset.id));
    });
  }

  function normalizeText(value) {
    return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAdminDate(value) {
    if (!value) return '—';
    const parsed = Date.parse(value);
    if (Number.isNaN(parsed)) return String(value);
    const locale = currentLanguage === 'kk' ? 'kk-KZ' : 'ru-RU';
    return new Date(parsed).toLocaleDateString(locale);
  }

  function getAdminSortableValue(booking, key) {
    const raw = booking?.[key] ?? '';
    if (key === 'date' || key === 'created') {
      const parsed = Date.parse(raw);
      return Number.isNaN(parsed) ? raw : parsed;
    }
    return normalizeText(raw);
  }

  function sortAdminBookings(bookings) {
    return [...bookings].sort((a, b) => {
      const valA = getAdminSortableValue(a, adminSort.key);
      const valB = getAdminSortableValue(b, adminSort.key);
      if (valA < valB) return adminSort.order === 'asc' ? -1 : 1;
      if (valA > valB) return adminSort.order === 'asc' ? 1 : -1;
      return 0;
    });
  }

  function updateAdminMeta(count) {
    const totalEl = qs('#admin-total');
    if (totalEl) totalEl.textContent = String(count);
  }

  function updateAdminEmptyState(count) {
    const emptyEl = qs('#admin-empty');
    const tableEl = qs('#admin-table');
    if (!emptyEl || !tableEl) return;
    const hasItems = count > 0;
    emptyEl.hidden = hasItems;
    tableEl.style.display = hasItems ? 'table' : 'none';
  }

  async function renderAdminDashboard() {
    adminBookings = await loadBookings();
    const dlBtn = qs('#download-json');
    if (dlBtn) dlBtn.disabled = adminBookings.length === 0;
    const sortedBookings = sortAdminBookings(adminBookings);
    renderAdminStats(adminBookings);
    renderAdminTable(sortedBookings);
    updateSortIndicators();
    updateAdminMeta(sortedBookings.length);
    updateAdminEmptyState(sortedBookings.length);

    // Add event listeners
    const searchInput = qs('#admin-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const searchTerm = normalizeText(searchInput.value);
        const filteredBookings = adminBookings.filter(b => {
          const name = normalizeText(b?.name);
          const phone = normalizeText(b?.phone);
          const car = normalizeText(b?.car);
          return name.includes(searchTerm) || phone.includes(searchTerm) || car.includes(searchTerm);
        });
        renderAdminTable(filteredBookings);
        updateAdminMeta(filteredBookings.length);
        updateAdminEmptyState(filteredBookings.length);
      });
    }

    qsa('#admin-table th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const sortKey = th.dataset.sort;
        if (adminSort.key === sortKey) {
          adminSort.order = adminSort.order === 'asc' ? 'desc' : 'asc';
        } else {
          adminSort.key = sortKey;
          adminSort.order = 'asc';
        }

        const sorted = sortAdminBookings(adminBookings);
        renderAdminTable(sorted);
        updateSortIndicators();
        updateAdminMeta(sorted.length);
        updateAdminEmptyState(sorted.length);
      });

      th.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          th.click();
        }
      });
    });
  }

  function updateSortIndicators() {
    qsa('#admin-table th[data-sort]').forEach(th => {
      th.classList.remove('sorted-asc', 'sorted-desc');
      th.setAttribute('aria-sort', 'none');
      if (th.dataset.sort === adminSort.key) {
        const sortClass = adminSort.order === 'asc' ? 'sorted-asc' : 'sorted-desc';
        th.classList.add(sortClass);
        th.setAttribute('aria-sort', adminSort.order === 'asc' ? 'ascending' : 'descending');
      }
    });
  }

  function renderAdminStats(bookings) {
    const statsContainer = qs('#admin-stats');
    if (!statsContainer) return;

    const carModels = bookings.map(b => b.car).filter(Boolean);
    const mostPopular = carModels.length
      ? Object.entries(carModels.reduce((acc, car) => (acc[car] = (acc[car] || 0) + 1, acc), {}))
          .sort((a, b) => b[1] - a[1])[0][0]
      : '—';

    const dates = bookings.map(b => b.date).filter(Boolean);
    const mostActiveDay = dates.length
      ? Object.entries(dates.reduce((acc, date) => (acc[date] = (acc[date] || 0) + 1, acc), {}))
          .sort((a, b) => b[1] - a[1])[0][0]
      : '—';

    statsContainer.innerHTML = `
      <div class="card"><h3>${t('admin_total')}</h3><p style="font-size: 24px; margin:0;">${bookings.length}</p></div>
      <div class="card"><h3>${t('admin_popular')}</h3><p style="font-size: 18px; margin:0;">${escapeHTML(mostPopular)}</p></div>
      <div class="card"><h3>${t('admin_active_day')}</h3><p style="font-size: 18px; margin:0;">${formatAdminDate(mostActiveDay)}</p></div>
    `;
  }

  function renderAdminTable(bookings) {
    const listContainer = qs('#admin-list');
    if (!listContainer) return;
    listContainer.innerHTML = bookings.map(b => `
      <tr>
        <td>${escapeHTML(b?.name || '—')}</td>
        <td>${escapeHTML(b?.phone || '—')}</td>
        <td>${escapeHTML(b?.car || '—')}</td>
        <td>${escapeHTML(formatAdminDate(b?.date))}</td>
      </tr>
    `).join('');
  }

  // events
  document.addEventListener('DOMContentLoaded', function(){
    // inventory page render & filter
    const filter = qs('#filter-type');
    const search = qs('#search-input');
    const priceMin = qs('#price-min');
    const priceMax = qs('#price-max');
    const sortBy = qs('#sort-by');
    
    if(filter || search || priceMin || priceMax || sortBy){ 
      [filter, search, priceMin, priceMax, sortBy].forEach(el => el?.addEventListener('input', () => {
        currentPage = 1;
        renderInventory();
        if(priceMin && priceMax) {
          qs('#price-min-display').textContent = formatPrice(+priceMin.value);
          qs('#price-max-display').textContent = formatPrice(+priceMax.value);
        }
      })); 
      renderInventory(); 
    }

    const inventoryEl = qs('#inventory'); if(inventoryEl) { inventoryEl.addEventListener('click', handleCardActions); }

    // booking form
    const form = qs('#booking-form');
    if(form){
      form.addEventListener('submit', async function(e){
        e.preventDefault();
        const customerName = qs('#name')?.value.trim() || '';
        const customerPhone = qs('#phone')?.value.trim() || '';
        const carId = +qs('#car-select')?.value || 0;
        const bookingDate = qs('#date')?.value || '';
        
        // Validate form
        if(!customerName || customerName.length < 2){ 
          alert('Пожалуйста, введите корректное имя (минимум 2 символа).');
          qs('#name')?.focus();
          return; 
        }
        if(!customerPhone || customerPhone.replace(/\D/g, '').length < 10){ 
          alert('Пожалуйста, введите корректный номер телефона.');
          qs('#phone')?.focus();
          return; 
        }
        if(!bookingDate){ 
          alert('Пожалуйста, выберите дату.');
          qs('#date')?.focus();
          return; 
        }
        
        const car = INVENTORY.find(i => i.id===carId);
        if(!car){ 
          alert('Пожалуйста, выберите автомобиль.');
          return;
        }
        
        const bookingData = { name: customerName, phone: customerPhone, car: car.brand + ' ' + car.model, date: bookingDate, created: new Date().toISOString() };
        
        try {
          const response = await saveBooking(bookingData);
          if (response.ok) {
            alert('Спасибо! Вы успешно записались на тест-драйв.');
            captureLead({
              source: 'booking_form',
              name: customerName,
              phone: customerPhone,
              message: `car=${car.brand} ${car.model}; date=${bookingDate}`
            });
            form.reset();
            renderBookings();
          } else {
            alert('Ошибка: не удалось отправить данные на сервер.');
          }
        } catch (err) {
          console.error('Booking error:', err);
          alert('Ошибка при отправке формы. Данные сохранены локально.');
          form.reset();
          renderBookings();
        }
      });
      renderBookings();
    }

    // admin page - download JSON
    const dlBtn = qs('#download-json');
    if(dlBtn){
      dlBtn.addEventListener('click', async function(){
        const bookings = await loadBookings();
        if (!bookings.length) {
          showNotification(t('admin_empty_title'), 'info');
          return;
        }
        const data = JSON.stringify(bookings, null, 2);
        const blob = new Blob([data], {type:'application/json'});
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bookings.json'; a.click();
      });
      renderAdminDashboard();
    }

    // contact form
    const contact = qs('#contact-form');
    if(contact){
      contact.addEventListener('submit', async function(e){
        e.preventDefault();
        const name = qs('#contact-name')?.value.trim();
        const email = qs('#contact-email')?.value.trim();
        const phone = qs('#contact-phone')?.value.trim();
        const subject = qs('#contact-subject')?.value;
        const message = qs('#contact-message')?.value.trim();

        if(!name || !email || !phone || !subject || !message){
          showNotification('Пожалуйста, заполните все поля', 'error');
          return;
        }

        const contactData = {
          name, email, phone, subject, message,
          sent: new Date().toISOString()
        };

        // Save to localStorage
        try {
          const messages = JSON.parse(localStorage.getItem('contact_messages') || '[]');
          messages.push(contactData);
          localStorage.setItem('contact_messages', JSON.stringify(messages));
          
          // Try to send to server if available
          if (isApiAvailable) {
            try {
              await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(contactData)
              });
            } catch (fetchErr) {
              console.log('API unavailable, saved locally');
            }
          }
          
          const resultDiv = qs('#contact-result');
          resultDiv.style.color = 'var(--success)';
          resultDiv.style.padding = '12px 16px';
          resultDiv.style.background = '#e8f5e9';
          resultDiv.style.borderRadius = '6px';
          resultDiv.textContent = '✓ ' + (t('contact_success') || 'Спасибо! Ваше сообщение отправлено. Мы скоро свяжемся с вами.');
          captureLead({
            source: 'contact_form',
            name,
            phone,
            message: `${subject}: ${message}`
          });
          contact.reset();
          setTimeout(() => resultDiv.textContent = '', 6000);
          showNotification('✓ Сообщение отправлено', 'success');
        } catch (err) {
          console.error('Contact form error:', err);
          showNotification('Ошибка при отправке сообщения', 'error');
        }
      });
    }

    // Modal events
    const modal = qs('#car-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal || e.target.classList.contains('modal-close')) closeModal(); });
    qs('#modal-body')?.addEventListener('click', e => e.stopPropagation()); // Prevent closing modal when clicking inside

    // hero image fallback
    const heroImg = qs('.hero-visual img');
    if(heroImg){ heroImg.onerror = ()=>heroImg.style.display='none' }

    // --- Chat Widget Logic ---
    const chatBubble = qs('#chat-bubble');
    const chatWidget = qs('#chat-widget');
    const chatClose = qs('#chat-close');
    const chatBody = qs('#chat-body');
    const chatInput = qs('#chat-input');
    const chatSend = qs('#chat-send');

    if (chatBubble && chatWidget && chatClose && chatBody && chatInput && chatSend) {
      const chatHistory = [];
      chatBubble.addEventListener('click', () => {
        chatWidget.style.display = 'flex';
        chatBubble.style.display = 'none';
      });

      chatClose.addEventListener('click', () => {
        chatWidget.style.display = 'none';
        chatBubble.style.display = 'block';
      });

      const sendMessage = async () => {
        const userPrompt = chatInput.value.trim();
        if (!userPrompt) return;

        // Display user message
        const userMessageEl = document.createElement('div');
        userMessageEl.className = 'chat-message user';
        userMessageEl.textContent = userPrompt;
        chatBody.appendChild(userMessageEl);
        chatHistory.push({ role: 'user', content: userPrompt });
        chatInput.value = '';
        chatBody.scrollTop = chatBody.scrollHeight;

        // Display typing indicator
        const typingEl = document.createElement('div');
        typingEl.className = 'chat-message typing';
        typingEl.textContent = t('chat_typing') || 'Печатает';
        chatBody.appendChild(typingEl);
        chatBody.scrollTop = chatBody.scrollHeight;

        try {
          const response = await fetch('/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: userPrompt,
              lang: currentLanguage,
              history: chatHistory.slice(-10)
            })
          });
          const data = await response.json();
          
          // Remove typing indicator
          typingEl.remove();

          // Display bot response
          const botMessageEl = document.createElement('div');
          botMessageEl.className = 'chat-message bot';
          botMessageEl.textContent = data.response || 'Извините, произошла ошибка.';
          chatBody.appendChild(botMessageEl);
          if (data.response) {
            chatHistory.push({ role: 'assistant', content: data.response });
          }
          chatBody.scrollTop = chatBody.scrollHeight;
        } catch (error) {
          console.error('Chat bot error:', error);
          typingEl.remove(); // Also remove on error
          const botMessageEl = document.createElement('div');
          botMessageEl.className = 'chat-message bot';
          botMessageEl.textContent = t('chat_unavailable') || 'Чат временно недоступен.';
          chatBody.appendChild(botMessageEl);
          chatBody.scrollTop = chatBody.scrollHeight;
        }
      };

      chatSend.addEventListener('click', sendMessage);
      chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    }

    // ========== INITIALIZE ALL FEATURES ==========
    initNewsletter();
    initLazyLoading();
    initAiAdvisor();
    initIntegrationCtas();
    initScrollProgress();
    initScrollReveal();
    
    // ========== LOCALIZATION INITIALIZATION ==========
    updateLanguageUI();
  });

  function updateLanguageUI() {
    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });

    // Update elements with data-i18n-content attribute
    document.querySelectorAll('[data-i18n-content]').forEach(el => {
      const key = el.getAttribute('data-i18n-content');
      el.textContent = t(key);
    });

    // Update active language button
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.remove('active');
      if (btn.textContent === (currentLanguage === 'ru' ? 'РУ' : 'КК')) {
        btn.classList.add('active');
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-placeholder]').forEach(el => {
      const key = el.getAttribute('data-placeholder');
      el.placeholder = t(key);
    });

    // Update aria labels
    document.querySelectorAll('[data-i18n-label]').forEach(el => {
      const key = el.getAttribute('data-i18n-label');
      el.setAttribute('aria-label', t(key));
    });

    // Update document language attribute
    document.documentElement.lang = currentLanguage === 'kk' ? 'kk' : 'ru';
    
    // ========== HAMBURGER MENU ==========
    const hamburger = qs('#hamburger');
    const mobileMenu = qs('#mobileMenu');
    if (hamburger && mobileMenu) {
      hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        hamburger.setAttribute('aria-expanded', hamburger.classList.contains('active'));
      });
      
      // Close menu on link click
      mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          hamburger.classList.remove('active');
          mobileMenu.classList.remove('active');
          hamburger.setAttribute('aria-expanded', 'false');
        });
      });
      
      // Close menu on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav')) {
          hamburger.classList.remove('active');
          mobileMenu.classList.remove('active');
          hamburger.setAttribute('aria-expanded', 'false');
        }
      });
    }
    
    // ========== INITIALIZE ALL FEATURES ==========
    initNewsletter();
    initLazyLoading();

    // Re-render inventory to apply translated dynamic labels.
    if (qs('#inventory')) {
      renderInventory();
    }
  }
})();
