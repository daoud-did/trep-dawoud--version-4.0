/**
 * TREP DAWOUD - Form Handling System
 * Advanced form management with validation, error handling, and data persistence
 */

class FormManager {
    constructor(formElement) {
        this.form = formElement;
        this.fields = {};
        this.errors = {};
        this.isDirty = false;
        this.isSubmitting = false;
        this.onSubmitCallback = null;
        this.onValidationCallback = null;
        this.initForm();
    }

    /**
     * Initialize form
     */
    initForm() {
        if (!this.form) return;

        // Collect all form fields
        const inputs = this.form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            this.fields[input.name] = {
                element: input,
                value: input.value,
                rules: this.parseRules(input),
                type: input.type
            };

            // Track changes
            input.addEventListener('change', () => {
                this.isDirty = true;
                this.validateField(input.name);
            });

            input.addEventListener('input', () => {
                this.isDirty = true;
            });

            // Real-time validation on blur
            input.addEventListener('blur', () => {
                this.validateField(input.name);
            });
        });

        // Handle form submission
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submit();
        });
    }

    /**
     * Parse validation rules from data attributes
     */
    parseRules(element) {
        const rules = {};
        const rulesAttr = element.dataset.rules;

        if (rulesAttr) {
            rulesAttr.split('|').forEach(rule => {
                const [ruleName, ...params] = rule.split(':');
                rules[ruleName.trim()] = params.length > 0 ? params.join(':') : true;
            });
        }

        return rules;
    }

    /**
     * Validate single field
     */
    validateField(fieldName) {
        const field = this.fields[fieldName];
        if (!field) return true;

        const value = field.element.value;
        const errors = [];

        // Required validation
        if (field.rules.required && !value.trim()) {
            errors.push('حقل مطلوب');
        }

        // Email validation
        if (field.rules.email && value && !this.isValidEmail(value)) {
            errors.push('بريد إلكتروني غير صحيح');
        }

        // Min length
        if (field.rules.min && value.length < parseInt(field.rules.min)) {
            errors.push(`يجب أن يكون الحد الأدنى ${field.rules.min} أحرف`);
        }

        // Max length
        if (field.rules.max && value.length > parseInt(field.rules.max)) {
            errors.push(`يجب أن لا يتجاوز ${field.rules.max} أحرف`);
        }

        // Pattern validation
        if (field.rules.pattern && value) {
            const pattern = new RegExp(field.rules.pattern);
            if (!pattern.test(value)) {
                errors.push('التنسيق غير صحيح');
            }
        }

        // Custom validation
        if (field.rules.custom && value) {
            const isValid = window[field.rules.custom]?.(value);
            if (!isValid) {
                errors.push('القيمة غير صحيحة');
            }
        }

        // Update errors
        if (errors.length > 0) {
            this.setFieldError(fieldName, errors[0]);
            return false;
        } else {
            this.clearFieldError(fieldName);
            return true;
        }
    }

    /**
     * Validate all fields
     */
    validateAll() {
        let isValid = true;

        for (const fieldName of Object.keys(this.fields)) {
            if (!this.validateField(fieldName)) {
                isValid = false;
            }
        }

        return isValid;
    }

    /**
     * Set field error
     */
    setFieldError(fieldName, message) {
        const field = this.fields[fieldName];
        if (!field) return;

        this.errors[fieldName] = message;
        
        // Add error styling
        field.element.classList.add('error');
        field.element.classList.remove('success');

        // Show error message
        let errorElement = field.element.parentElement?.querySelector('.error-message');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            field.element.parentElement?.appendChild(errorElement);
        }
        errorElement.textContent = message;

        if (this.onValidationCallback) {
            this.onValidationCallback(fieldName, false, message);
        }
    }

    /**
     * Clear field error
     */
    clearFieldError(fieldName) {
        const field = this.fields[fieldName];
        if (!field) return;

        delete this.errors[fieldName];

        // Remove error styling
        field.element.classList.remove('error');
        field.element.classList.add('success');

        // Remove error message
        const errorElement = field.element.parentElement?.querySelector('.error-message');
        if (errorElement) {
            errorElement.remove();
        }

        if (this.onValidationCallback) {
            this.onValidationCallback(fieldName, true, null);
        }
    }

    /**
     * Get form data
     */
    getData() {
        const data = {};

        for (const [fieldName, field] of Object.entries(this.fields)) {
            if (field.type === 'checkbox') {
                data[fieldName] = field.element.checked;
            } else if (field.type === 'radio') {
                const checked = this.form.querySelector(`input[name="${fieldName}"]:checked`);
                data[fieldName] = checked?.value || '';
            } else {
                data[fieldName] = field.element.value;
            }
        }

        return data;
    }

    /**
     * Set form data
     */
    setData(data) {
        for (const [fieldName, value] of Object.entries(data)) {
            const field = this.fields[fieldName];
            if (field) {
                if (field.type === 'checkbox') {
                    field.element.checked = value;
                } else {
                    field.element.value = value;
                }
            }
        }
    }

    /**
     * Reset form
     */
    reset() {
        this.form.reset();
        this.errors = {};
        this.isDirty = false;

        for (const field of Object.values(this.fields)) {
            field.element.classList.remove('error', 'success');
            const errorElement = field.element.parentElement?.querySelector('.error-message');
            if (errorElement) {
                errorElement.remove();
            }
        }
    }

    /**
     * Submit form
     */
    async submit() {
        if (this.isSubmitting) return;

        if (!this.validateAll()) {
            return;
        }

        this.isSubmitting = true;
        const submitBtn = this.form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.dataset.originalText = submitBtn.textContent;
            submitBtn.textContent = 'جاري...';
        }

        try {
            const data = this.getData();

            if (this.onSubmitCallback) {
                await this.onSubmitCallback(data);
            }

            this.isDirty = false;
        } catch (error) {
            console.error('Form submission error:', error);
        } finally {
            this.isSubmitting = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = submitBtn.dataset.originalText;
            }
        }
    }

    /**
     * Set submit callback
     */
    onSubmit(callback) {
        this.onSubmitCallback = callback;
    }

    /**
     * Set validation callback
     */
    onValidation(callback) {
        this.onValidationCallback = callback;
    }

    /**
     * Check if form is valid
     */
    isValid() {
        return Object.keys(this.errors).length === 0;
    }

    /**
     * Check if form is dirty
     */
    isDirtyForm() {
        return this.isDirty;
    }

    /**
     * Get all errors
     */
    getErrors() {
        return this.errors;
    }

    /**
     * Email validation helper
     */
    isValidEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    /**
     * Disable form
     */
    disable() {
        for (const field of Object.values(this.fields)) {
            field.element.disabled = true;
        }
        const submitBtn = this.form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
    }

    /**
     * Enable form
     */
    enable() {
        for (const field of Object.values(this.fields)) {
            field.element.disabled = false;
        }
        const submitBtn = this.form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = false;
    }
}

/**
 * Form Builder for dynamic form creation
 */
class FormBuilder {
    constructor(config = {}) {
        this.fields = [];
        this.formConfig = config;
    }

    /**
     * Add text field
     */
    addTextField(name, label, options = {}) {
        this.fields.push({
            type: 'text',
            name,
            label,
            ...options
        });
        return this;
    }

    /**
     * Add email field
     */
    addEmailField(name, label, options = {}) {
        this.fields.push({
            type: 'email',
            name,
            label,
            rules: 'email|required',
            ...options
        });
        return this;
    }

    /**
     * Add password field
     */
    addPasswordField(name, label, options = {}) {
        this.fields.push({
            type: 'password',
            name,
            label,
            rules: 'required|min:8',
            ...options
        });
        return this;
    }

    /**
     * Add textarea field
     */
    addTextAreaField(name, label, options = {}) {
        this.fields.push({
            type: 'textarea',
            name,
            label,
            ...options
        });
        return this;
    }

    /**
     * Add select field
     */
    addSelectField(name, label, options = {}, selectOptions = []) {
        this.fields.push({
            type: 'select',
            name,
            label,
            selectOptions,
            ...options
        });
        return this;
    }

    /**
     * Add checkbox field
     */
    addCheckboxField(name, label, options = {}) {
        this.fields.push({
            type: 'checkbox',
            name,
            label,
            ...options
        });
        return this;
    }

    /**
     * Add radio field
     */
    addRadioField(name, label, options = {}, radioOptions = []) {
        this.fields.push({
            type: 'radio',
            name,
            label,
            radioOptions,
            ...options
        });
        return this;
    }

    /**
     * Build form HTML
     */
    build() {
        const form = document.createElement('form');
        form.className = 'dynamic-form';

        this.fields.forEach(field => {
            const fieldGroup = document.createElement('div');
            fieldGroup.className = 'form-group';

            let fieldHTML = '';

            // Add label
            if (field.label) {
                const label = document.createElement('label');
                label.htmlFor = field.name;
                label.textContent = field.label;
                fieldGroup.appendChild(label);
            }

            // Create field
            switch (field.type) {
                case 'textarea':
                    const textarea = document.createElement('textarea');
                    textarea.name = field.name;
                    textarea.rows = field.rows || 4;
                    textarea.placeholder = field.placeholder || '';
                    if (field.rules) textarea.dataset.rules = field.rules;
                    fieldGroup.appendChild(textarea);
                    break;

                case 'select':
                    const select = document.createElement('select');
                    select.name = field.name;
                    if (field.rules) select.dataset.rules = field.rules;

                    if (field.selectOptions) {
                        field.selectOptions.forEach(option => {
                            const opt = document.createElement('option');
                            opt.value = option.value || option;
                            opt.textContent = option.label || option;
                            select.appendChild(opt);
                        });
                    }

                    fieldGroup.appendChild(select);
                    break;

                case 'checkbox':
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.name = field.name;
                    checkbox.id = field.name;
                    fieldGroup.appendChild(checkbox);
                    break;

                case 'radio':
                    if (field.radioOptions) {
                        field.radioOptions.forEach(option => {
                            const container = document.createElement('div');
                            container.className = 'radio-option';

                            const radio = document.createElement('input');
                            radio.type = 'radio';
                            radio.name = field.name;
                            radio.value = option.value || option;
                            radio.id = `${field.name}-${option.value || option}`;

                            const label = document.createElement('label');
                            label.htmlFor = radio.id;
                            label.textContent = option.label || option;

                            container.appendChild(radio);
                            container.appendChild(label);
                            fieldGroup.appendChild(container);
                        });
                    }
                    break;

                default: // text, email, password, etc.
                    const input = document.createElement('input');
                    input.type = field.type;
                    input.name = field.name;
                    input.id = field.name;
                    input.placeholder = field.placeholder || '';
                    input.required = field.required || false;
                    if (field.rules) input.dataset.rules = field.rules;
                    fieldGroup.appendChild(input);
            }

            form.appendChild(fieldGroup);
        });

        // Add submit button
        const submitGroup = document.createElement('div');
        submitGroup.className = 'form-group';
        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'btn btn-primary';
        submitBtn.textContent = this.formConfig.submitText || 'إرسال';
        submitGroup.appendChild(submitBtn);
        form.appendChild(submitGroup);

        return form;
    }
}

// Export classes
window.FormManager = FormManager;
window.FormBuilder = FormBuilder;
