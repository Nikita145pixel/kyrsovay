(function () {
  'use strict';

  document.documentElement.classList.add('js-enabled');

  var menuButton = document.querySelector('.menu-toggle');
  var navigation = document.querySelector('.nav-bar');

  if (menuButton && navigation) {
    menuButton.addEventListener('click', function () {
      var isOpen = navigation.classList.toggle('is-open');
      menuButton.classList.toggle('is-active', isOpen);
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });

    navigation.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        navigation.classList.remove('is-open');
        menuButton.classList.remove('is-active');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Открыть меню');
      }
    });
  }

  var phoneFields = document.querySelectorAll('input[type="tel"]');

  phoneFields.forEach(function (field) {
    field.addEventListener('input', function () {
      field.value = formatPhone(field.value);
    });
  });

  var password = document.getElementById('new-password');
  var meter = document.querySelector('.password-meter');

  if (password && meter) {
    password.addEventListener('input', function () {
      meter.dataset.level = getPasswordLevel(password.value);
    });
  }

  document.querySelectorAll('.js-form').forEach(function (form) {
    prepareErrors(form);

    form.addEventListener('submit', function (event) {
      var errors = validateForm(form);
      clearErrors(form);

      if (errors.length) {
        event.preventDefault();
        errors.forEach(function (item) {
          showFieldError(item.field, item.message);
        });
        showFormMessage(form, 'Проверьте выделенные поля и попробуйте ещё раз.', 'error');
        var firstField = errors[0].field;
        if (firstField && typeof firstField.focus === 'function') {
          firstField.focus();
        }
        return;
      }

      showFormMessage(form, form.dataset.success || 'Форма проверена.', 'success');

      if (form.getAttribute('action') === '#') {
        event.preventDefault();
        form.reset();
        if (meter) {
          meter.dataset.level = '';
        }
      }
    });
  });

  window.switchAuthTab = function (tab) {
    var buttons = document.querySelectorAll('.auth-tabs .tab-btn');
    var forms = document.querySelectorAll('.auth-form');

    buttons.forEach(function (btn) {
      btn.classList.remove('active');
    });
    forms.forEach(function (form) {
      form.classList.remove('active');
    });

    if (tab === 'login') {
      if (buttons[0]) buttons[0].classList.add('active');
      var loginForm = document.getElementById('loginForm');
      if (loginForm) loginForm.classList.add('active');
    } else {
      if (buttons[1]) buttons[1].classList.add('active');
      var registerForm = document.getElementById('registerForm');
      if (registerForm) registerForm.classList.add('active');
    }
  };

  function formatPhone(value) {
    var digits = value.replace(/\D/g, '').slice(0, 11);

    if (digits[0] === '8') {
      digits = '7' + digits.slice(1);
    }
    if (digits[0] !== '7' && digits.length) {
      digits = '7' + digits;
    }

    var part = digits.slice(1);
    var result = '+7';

    if (part.length > 0) result += ' (' + part.slice(0, 3);
    if (part.length >= 3) result += ')';
    if (part.length > 3) result += ' ' + part.slice(3, 6);
    if (part.length > 6) result += '-' + part.slice(6, 8);
    if (part.length > 8) result += '-' + part.slice(8, 10);

    return result;
  }

  function prepareErrors(form) {
    form.querySelectorAll('input, select, textarea').forEach(function (field) {
      if (!field.id) return;
      if (document.getElementById(field.id + '-error')) return;
      var error = document.createElement('div');
      error.className = 'field-error';
      error.id = field.id + '-error';
      error.setAttribute('aria-live', 'polite');

      var group = field.closest('.form-group') || field.closest('.checkbox-field') || field.parentElement;
      group.appendChild(error);
    });
  }

  function clearErrors(form) {
    form.querySelectorAll('.is-invalid').forEach(function (field) {
      field.classList.remove('is-invalid');
      field.removeAttribute('aria-invalid');
    });
    form.querySelectorAll('.field-error').forEach(function (error) {
      error.textContent = '';
    });
  }

  function showFieldError(field, message) {
    field.classList.add('is-invalid');
    field.setAttribute('aria-invalid', 'true');
    if (field.id) {
      var error = document.getElementById(field.id + '-error');
      if (error) {
        error.textContent = message;
      }
    }
  }

  function showFormMessage(form, message, type) {
    var box = form.querySelector('.form-message');
    if (!box) {
      box = document.createElement('div');
      form.appendChild(box);
    }
    box.className = 'form-message form-message--' + type;
    box.textContent = message;
  }

  function validateForm(form) {
    var errors = [];
    var fields = Array.prototype.slice.call(form.querySelectorAll('input, select, textarea'));

    fields.forEach(function (field) {
      if (field.type === 'checkbox' && field.required && !field.checked) {
        errors.push({ field: field, message: 'Нужно подтвердить согласие.' });
        return;
      }

      if (field.required && !String(field.value || '').trim()) {
        errors.push({ field: field, message: 'Заполните это поле.' });
        return;
      }

      if (field.type === 'email' && field.value && !isEmail(field.value)) {
        errors.push({ field: field, message: 'Введите корректный e-mail.' });
      }

      if (field.type === 'tel' && field.value && onlyDigits(field.value).length < 11) {
        errors.push({ field: field, message: 'Введите телефон полностью.' });
      }

      if (field.id === 'account' && field.value && !/^\d{6,12}$/.test(field.value.trim())) {
        errors.push({ field: field, message: 'Лицевой счёт должен содержать от 6 до 12 цифр.' });
      }
    });

    var newPassword = form.querySelector('#new-password');
    var repeatPassword = form.querySelector('#repeat-password');

    if (newPassword && newPassword.value && getPasswordScore(newPassword.value) < 3) {
      errors.push({ field: newPassword, message: 'Пароль слишком простой.' });
    }

    if (newPassword && repeatPassword && newPassword.value !== repeatPassword.value) {
      errors.push({ field: repeatPassword, message: 'Пароли не совпадают.' });
    }

    var cold = form.querySelector('#cold-water');
    var hot = form.querySelector('#hot-water');

    if (cold && hot && !cold.value && !hot.value) {
      errors.push({ field: cold, message: 'Укажите хотя бы одно показание.' });
    }

    return errors;
  }

  function onlyDigits(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  function getPasswordScore(value) {
    var score = 0;
    if (value.length >= 8) score += 1;
    if (/[a-zа-я]/i.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^a-zа-я0-9]/i.test(value)) score += 1;
    return score;
  }

  function getPasswordLevel(value) {
    var score = getPasswordScore(value);
    if (!value) return '';
    if (score >= 4) return 'strong';
    if (score === 3) return 'medium';
    return 'weak';
  }
})();
