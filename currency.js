// ===== إدارة العملة وسعر الصرف (دولار -> ليرة سورية) =====

(function (global) {
    const STORAGE_KEY = 'drlaptop-currency-settings';
    const DEFAULT_SETTINGS = {
        exchangeRate: 145,     // 1 USD = 145 ل.س (قابلة للتعديل من لوحة التحكم)
        currencySymbol: 'ل.س',
        currencyCode: 'SYP',
        roundTo: 1,            // التقريب لأقرب: 1 (عدد صحيح) أو 5 / 10 / 50 / 100 / 500 / 1000
        updatedAt: ''
    };

    function sanitizeSettings(raw) {
        const rate = Number(raw && raw.exchangeRate);
        const roundTo = Number(raw && raw.roundTo);
        const symbol = (raw && typeof raw.currencySymbol === 'string' && raw.currencySymbol.trim())
            ? raw.currencySymbol.trim()
            : DEFAULT_SETTINGS.currencySymbol;
        const code = (raw && typeof raw.currencyCode === 'string' && raw.currencyCode.trim())
            ? raw.currencyCode.trim()
            : DEFAULT_SETTINGS.currencyCode;

        return {
            exchangeRate: Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_SETTINGS.exchangeRate,
            currencySymbol: symbol,
            currencyCode: code,
            roundTo: Number.isFinite(roundTo) && roundTo > 0 ? roundTo : 1,
            updatedAt: (raw && raw.updatedAt) ? String(raw.updatedAt) : ''
        };
    }

    function readLocal() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) return null;
            return sanitizeSettings(JSON.parse(saved));
        } catch (e) {
            return null;
        }
    }

    const CurrencyManager = {
        STORAGE_KEY,
        DEFAULT_SETTINGS,
        settings: readLocal() || { ...DEFAULT_SETTINGS },

        getSettings() {
            return { ...this.settings };
        },

        saveLocal(newSettings) {
            const clean = sanitizeSettings({
                ...this.settings,
                ...newSettings,
                updatedAt: new Date().toISOString().split('T')[0]
            });
            this.settings = clean;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
            } catch (e) {
                console.warn('تعذر حفظ إعدادات العملة محلياً:', e);
            }
            return clean;
        },

        async load() {
            // ابدأ بالقيمة المحفوظة محلياً إن وجدت
            const local = readLocal();
            if (local) {
                this.settings = local;
            }
            // حاول جلب الإعدادات المحدثة من settings.json (لتظهر لكل الزوار)
            try {
                const res = await fetch('settings.json?t=' + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    const clean = sanitizeSettings(data);
                    this.settings = clean;
                    try {
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
                    } catch (e) {}
                }
            } catch (e) {
                console.warn('استخدام سعر الصرف المحلي لعدم توفر settings.json');
            }
            return this.getSettings();
        },

        getRate() {
            return this.settings.exchangeRate;
        },

        getSymbol() {
            return this.settings.currencySymbol;
        },

        toSyp(usdPrice) {
            const numeric = Number(usdPrice);
            if (!Number.isFinite(numeric)) return 0;
            const raw = numeric * this.settings.exchangeRate;
            const step = this.settings.roundTo || 1;
            if (step > 1) {
                return Math.round(raw / step) * step;
            }
            return Math.round(raw);
        },

        formatNumber(value) {
            const numeric = Number(value);
            if (!Number.isFinite(numeric)) return '0';
            return numeric.toLocaleString('ar-SA');
        },

        formatSyp(usdPrice) {
            return `${this.formatNumber(this.toSyp(usdPrice))} ${this.settings.currencySymbol}`;
        },

        formatUsd(usdPrice) {
            const numeric = Number(usdPrice);
            if (!Number.isFinite(numeric)) return '0 $';
            return `${numeric.toLocaleString('ar-SA')} $`;
        },

        formatRawSyp(sypAmount) {
            return `${this.formatNumber(Math.round(Number(sypAmount) || 0))} ${this.settings.currencySymbol}`;
        }
    };

    global.CurrencyManager = CurrencyManager;
})(window);
