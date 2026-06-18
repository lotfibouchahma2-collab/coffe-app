// app.js - مدير القهوة
// منطق التحكم، العمليات الحسابية، وتخزين البيانات محلياً (LocalStorage) بالدينار مع الأرشيف التاريخي

// البيانات الافتراضية للتطبيق في حال تشغيله لأول مرة
const DEFAULT_COUNTABLE_ITEMS = [
    { id: "c1", name: "مياه معدنية 330 مل", cost: 0.50, price: 1.50, initialStock: 100, remainingStock: 100 },
    { id: "c2", name: "مشروب غازي", cost: 1.50, price: 3.00, initialStock: 50, remainingStock: 50 },
    { id: "c3", name: "شاي نعناع (أكياس)", cost: 0.20, price: 2.00, initialStock: 60, remainingStock: 60 },
    { id: "c4", name: "شاي زنجبيل (أكياس)", cost: 0.30, price: 2.50, initialStock: 40, remainingStock: 40 },
    { id: "c5", name: "كرواسون شوكولاتة", cost: 2.00, price: 5.00, initialStock: 30, remainingStock: 30 }
];

const DEFAULT_WEIGHTED_DRINKS = [
    { id: "w1", name: "قهوة إسبريسو / مقطرة", rawCost: 124.00, cupCost: 2.00, cupPrice: 10.00, yieldStandard: 62, initialWeight: 2.0, remainingWeight: 2.0 }
];

// حالة التطبيق العامة (Application State)
let state = {
    countableItems: [],
    weightedDrinks: [],
    historyLog: [],
    cafeName: "مقهى: مهدي بوشحمة",
    managerName: "مهدي بوشحمة"
};

// تخزين الحسابات الحالية مؤقتاً عند النقر على "حساب حصيلة اليوم" للتمكن من أرشفتها
let currentCalculation = null;

// عند تحميل الصفحة
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

// تهيئة التطبيق واسترجاع البيانات
function initApp() {
    updateDateBadge();

    // 1. تحميل واستعادة المظهر المفضل
    const savedTheme = localStorage.getItem("cafe_theme");
    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        updateThemeIcon(true);
    } else {
        document.body.classList.remove("light-theme");
        updateThemeIcon(false);
    }

    // 2. استرجاع معلومات المقهى والمدير
    let savedCafeName = localStorage.getItem("cafe_name");
    let savedManagerName = localStorage.getItem("cafe_manager");

    if (!savedCafeName || savedCafeName === "مقهى الياسمين") {
        savedCafeName = "مقهى: مهدي بوشحمة";
        localStorage.setItem("cafe_name", savedCafeName);
    }
    if (!savedManagerName || savedManagerName === "أحمد محمد") {
        savedManagerName = "مهدي بوشحمة";
        localStorage.setItem("cafe_manager", savedManagerName);
    }

    state.cafeName = savedCafeName;
    state.managerName = savedManagerName;

    updateCafeHeaderUI();

    const cafeNameInput = document.getElementById("cafe-name-input");
    const managerNameInput = document.getElementById("manager-name-input");
    if (cafeNameInput) cafeNameInput.value = state.cafeName;
    if (managerNameInput) managerNameInput.value = state.managerName;

    // 3. تحميل السلع والمشروبات من LocalStorage
    const savedCountable = localStorage.getItem("cafe_countable_items");
    const savedWeighted = localStorage.getItem("cafe_weighted_drinks");
    const savedHistory = localStorage.getItem("cafe_history_log");

    if (savedCountable) {
        state.countableItems = JSON.parse(savedCountable);
    } else {
        state.countableItems = JSON.parse(JSON.stringify(DEFAULT_COUNTABLE_ITEMS));
    }

    if (savedWeighted) {
        state.weightedDrinks = JSON.parse(savedWeighted);
    } else {
        state.weightedDrinks = JSON.parse(JSON.stringify(DEFAULT_WEIGHTED_DRINKS));
    }

    if (savedHistory) {
        state.historyLog = JSON.parse(savedHistory);
    } else {
        state.historyLog = [];
    }

    migrateDataSchema();

    saveStateToLocalStorage();

    handleTypeChange();

    renderAuditLists();
    renderSettingsLists();
    renderHistoryLog();
}

// معالجة هجرة البيانات وإصلاح الحقول الناقصة
function migrateDataSchema() {
    state.countableItems.forEach(item => {
        if (item.cost === undefined) item.cost = 0;
        if (item.price === undefined) item.price = 0;
        if (item.initialStock === undefined) item.initialStock = 0;
        if (item.remainingStock === undefined) item.remainingStock = item.initialStock;
    });

    state.weightedDrinks.forEach(drink => {
        if (drink.initialWeight === undefined) drink.initialWeight = 2.0;
        if (drink.remainingWeight === undefined) drink.remainingWeight = drink.initialWeight;
        if (drink.yieldStandard === undefined) drink.yieldStandard = 62;
        if (drink.cupCost === undefined) drink.cupCost = 2.00;
        if (drink.cupPrice === undefined) drink.cupPrice = 10.00;
        if (drink.rawCost === undefined) {
            drink.rawCost = drink.cupCost * drink.yieldStandard;
        }
    });
}

// حفظ الحالة في التخزين المحلي
function saveStateToLocalStorage() {
    localStorage.setItem("cafe_countable_items", JSON.stringify(state.countableItems));
    localStorage.setItem("cafe_weighted_drinks", JSON.stringify(state.weightedDrinks));
    localStorage.setItem("cafe_history_log", JSON.stringify(state.historyLog));
}

// تحديث شارة التاريخ
function updateDateBadge() {
    const dateBadge = document.getElementById("current-date-badge");
    if (dateBadge) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateBadge.innerText = new Date().toLocaleDateString('ar-SA', options);
    }
}

// تحديث واجهة ترويسة التطبيق ببيانات المدير والمقهى
function updateCafeHeaderUI() {
    const cafeNameEl = document.getElementById("display-cafe-name");
    const managerNameEl = document.getElementById("display-manager-name");

    if (cafeNameEl) cafeNameEl.innerText = state.cafeName;
    if (managerNameEl) managerNameEl.innerText = `المدير: ${state.managerName}`;
}

// حفظ معلومات المقهى والمدير
function saveCafeInfo(e) {
    e.preventDefault();

    const newCafeName = document.getElementById("cafe-name-input").value.trim();
    const newManagerName = document.getElementById("manager-name-input").value.trim();

    if (!newCafeName || !newManagerName) {
        showToast("⚠️ يرجى إدخال اسم المقهى واسم المدير.", "warning");
        return;
    }

    state.cafeName = newCafeName;
    state.managerName = newManagerName;

    localStorage.setItem("cafe_name", newCafeName);
    localStorage.setItem("cafe_manager", newManagerName);

    updateCafeHeaderUI();
    showToast("💾 تم حفظ بيانات المقهى والمدير بنجاح!", "success");
}

// التبديل بين التبويبات الثلاثة
function switchTab(tabId) {
    document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));

    if (tabId === 'audit') {
        document.getElementById("tab-audit").classList.add("active");
        document.getElementById("tab-audit-btn").classList.add("active");
        renderAuditLists();
    } else if (tabId === 'history') {
        document.getElementById("tab-history").classList.add("active");
        document.getElementById("tab-history-btn").classList.add("active");
        renderHistoryLog();
    } else if (tabId === 'settings') {
        document.getElementById("tab-settings").classList.add("active");
        document.getElementById("tab-settings-btn").classList.add("active");
        renderSettingsLists();
    }
}

/* ==========================================================================
   تبديل المظهر (Dark / Light Mode) وملء الشاشة (Fullscreen)
   ========================================================================== */

function toggleTheme() {
    const body = document.body;
    body.classList.toggle("light-theme");
    
    const isLight = body.classList.contains("light-theme");
    localStorage.setItem("cafe_theme", isLight ? "light" : "dark");
    
    updateThemeIcon(isLight);
    showToast(isLight ? "☀️ تم تفعيل المظهر المضيء" : "🌙 تم تفعيل المظهر المظلم", "success");
}

function updateThemeIcon(isLight) {
    const btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;
    
    if (isLight) {
        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
        `;
    } else {
        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
        `;
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => {
            updateFullscreenIcon(true);
            showToast("🖥️ تم تفعيل ملء الشاشة", "success");
        }).catch(err => {
            showToast("⚠️ عذراً، لا يمكن تفعيل ملء الشاشة على هذا الجهاز.", "warning");
        });
    } else {
        document.exitFullscreen().then(() => {
            updateFullscreenIcon(false);
            showToast("🖥️ تم إلغاء ملء الشاشة", "success");
        });
    }
}

function updateFullscreenIcon(isFullscreen) {
    const btn = document.getElementById("fullscreen-toggle-btn");
    if (!btn) return;
    
    if (isFullscreen) {
        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 14h6v6m10-6h-6v6M4 10h6V4m10 6h-6V4"></path>
            </svg>
        `;
    } else {
        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
            </svg>
        `;
    }
}

document.addEventListener("fullscreenchange", () => {
    updateFullscreenIcon(!!document.fullscreenElement);
});

/* ==========================================================================
   التحكم في النموذج الموحد لإضافة السلع والمشروبات
   ========================================================================== */

function handleTypeChange() {
    const typeSelect = document.getElementById("item-type-select");
    if (!typeSelect) return;

    const selectedType = typeSelect.value;
    
    const labelCost = document.getElementById("label-item-cost");
    const labelPrice = document.getElementById("label-item-price");
    
    const fieldCountableInit = document.getElementById("field-countable-init");
    const inputCountableInit = document.getElementById("item-init");
    
    const fieldWeightedInit = document.getElementById("field-weighted-init");
    const inputWeightedInit = document.getElementById("item-weight-init");

    const fieldWeightedYield = document.getElementById("field-weighted-yield");
    const inputWeightedYield = document.getElementById("item-yield");

    if (selectedType === "countable") {
        labelCost.innerText = "تكلفة الشراء للقطعة (دينار)";
        labelPrice.innerText = "سعر بيع القطعة (دينار)";
        
        fieldCountableInit.style.display = "flex";
        inputCountableInit.setAttribute("required", "required");
        
        fieldWeightedInit.style.display = "none";
        inputWeightedInit.removeAttribute("required");

        fieldWeightedYield.style.display = "none";
        inputWeightedYield.removeAttribute("required");
    } else {
        labelCost.innerText = "تكلفة شراء الكيلوغرام الواحد (دينار)";
        labelPrice.innerText = "سعر بيع الكوب الواحد (دينار)";
        
        fieldCountableInit.style.display = "none";
        inputCountableInit.removeAttribute("required");
        
        fieldWeightedInit.style.display = "flex";
        inputWeightedInit.setAttribute("required", "required");

        fieldWeightedYield.style.display = "flex";
        inputWeightedYield.setAttribute("required", "required");
    }
}

function handleFormSubmit(e) {
    e.preventDefault();

    const typeSelect = document.getElementById("item-type-select");
    const selectedType = typeSelect.value;

    const name = document.getElementById("item-name").value.trim();
    const cost = parseFloat(document.getElementById("item-cost").value);
    const price = parseFloat(document.getElementById("item-price").value);

    if (!name || isNaN(cost) || isNaN(price)) {
        showToast("⚠️ يرجى ملء الحقول الأساسية بشكل صحيح.", "warning");
        return;
    }

    if (selectedType === "countable") {
        const initStock = parseInt(document.getElementById("item-init").value);
        if (isNaN(initStock) || initStock < 0) {
            showToast("⚠️ يرجى إدخال كمية ابتدائية صحيحة.", "warning");
            return;
        }

        const newItem = {
            id: "c_" + Date.now(),
            name: name,
            cost: cost,
            price: price,
            initialStock: initStock,
            remainingStock: initStock
        };

        state.countableItems.push(newItem);
        showToast(`📦 تمت إضافة السلعة بالقطعة "${name}" بنجاح!`, "success");

    } else {
        const initWeight = parseFloat(document.getElementById("item-weight-init").value);
        const yieldStd = parseFloat(document.getElementById("item-yield").value);

        if (isNaN(initWeight) || initWeight < 0) {
            showToast("⚠️ يرجى إدخال وزن ابتدائي صحيح بالـ كجم.", "warning");
            return;
        }
        if (isNaN(yieldStd) || yieldStd <= 0) {
            showToast("⚠️ يرجى إدخال معيار إنتاجي صحيح للقهوة.", "warning");
            return;
        }

        const cupCost = cost / yieldStd;

        const newDrink = {
            id: "w_" + Date.now(),
            name: name,
            rawCost: cost,
            cupCost: cupCost,
            cupPrice: price,
            initialWeight: initWeight,
            remainingWeight: initWeight,
            yieldStandard: yieldStd
        };

        state.weightedDrinks.push(newDrink);
        showToast(`☕ تمت إضافة المشروب الموزون "${name}" بنجاح! تم احتساب تكلفة الكوب: ${cupCost.toFixed(2)} دينار`, "success");
    }

    saveStateToLocalStorage();
    renderSettingsLists();
    renderAuditLists();

    document.getElementById("unified-item-form").reset();
    handleTypeChange();
}

/* ==========================================================================
   تبويب الجرد اليومي (Daily Audit Tab)
   ========================================================================== */

function renderAuditLists() {
    const countableContainer = document.getElementById("countable-audit-list");
    countableContainer.innerHTML = "";

    if (state.countableItems.length === 0) {
        countableContainer.innerHTML = '<div class="empty-state">لا توجد سلع بالقطعة مضافة بعد. انتقل للإعدادات للإضافة.</div>';
    } else {
        state.countableItems.forEach(item => {
            const row = document.createElement("div");
            row.className = "audit-row";
            
            const priceVal = item.price || 0;
            const initStockVal = item.initialStock || 0;
            const remStockVal = item.remainingStock !== undefined ? item.remainingStock : initStockVal;

            row.innerHTML = `
                <div class="item-info">
                    <span class="item-title">${item.name}</span>
                    <span class="item-meta">البداية: ${initStockVal} قطعة/كيس | البيع: ${priceVal.toFixed(2)} دينار</span>
                </div>
                <div class="item-control-wrapper">
                    <div class="quantity-control">
                        <button type="button" class="quantity-btn" onclick="adjustCount('${item.id}', 1)">+</button>
                        <input type="number" 
                               class="quantity-input" 
                               id="input-cnt-${item.id}" 
                               value="${remStockVal}" 
                               min="0" 
                               max="${initStockVal}" 
                               onchange="updateCountableStock('${item.id}', this.value)">
                        <button type="button" class="quantity-btn" onclick="adjustCount('${item.id}', -1)">-</button>
                    </div>
                </div>
            `;
            countableContainer.appendChild(row);
        });
    }

    const weightedContainer = document.getElementById("weighted-audit-list");
    weightedContainer.innerHTML = "";

    if (state.weightedDrinks.length === 0) {
        weightedContainer.innerHTML = '<div class="empty-state">لا توجد مشروبات بالموزون مضافة بعد. انتقل للإعدادات للإضافة.</div>';
    } else {
        state.weightedDrinks.forEach(drink => {
            const row = document.createElement("div");
            row.className = "audit-row";
            
            const initWeightVal = drink.initialWeight || 0;
            const currentVal = drink.remainingWeight !== undefined ? drink.remainingWeight : initWeightVal;
            const yieldVal = drink.yieldStandard || 0;

            row.innerHTML = `
                <div class="item-info">
                    <span class="item-title">${drink.name}</span>
                    <span class="item-meta">البداية: ${initWeightVal.toFixed(3)} كجم | المعيار: ${yieldVal} كوب/كجم</span>
                </div>
                <div class="item-control-wrapper">
                    <div class="weight-input-container">
                        <input type="number" 
                               step="0.001" 
                               min="0" 
                               max="${initWeightVal}" 
                               class="weight-input" 
                               id="input-wgt-${drink.id}" 
                               value="${currentVal}" 
                               placeholder="0.000" 
                               onchange="updateWeightedRemaining('${drink.id}', this.value)">
                        <span class="weight-unit-label">كجم متبقي</span>
                    </div>
                </div>
            `;
            weightedContainer.appendChild(row);
        });
    }
}

function adjustCount(itemId, amount) {
    const item = state.countableItems.find(i => i.id === itemId);
    if (!item) return;

    let currentValue = parseInt(document.getElementById(`input-cnt-${itemId}`).value) || 0;
    let newValue = currentValue + amount;

    if (newValue < 0) newValue = 0;
    if (newValue > item.initialStock) newValue = item.initialStock;

    document.getElementById(`input-cnt-${itemId}`).value = newValue;
    updateCountableStock(itemId, newValue);
}

function updateCountableStock(itemId, value) {
    const item = state.countableItems.find(i => i.id === itemId);
    if (item) {
        let val = parseInt(value);
        if (isNaN(val) || val < 0) val = 0;
        if (val > item.initialStock) {
            val = item.initialStock;
            document.getElementById(`input-cnt-${itemId}`).value = val;
            showToast(`⚠️ العدد المتبقي لا يمكن أن يتخطى البداية (${item.initialStock})`, 'warning');
        }
        item.remainingStock = val;
        saveStateToLocalStorage();
    }
}

function updateWeightedRemaining(drinkId, value) {
    const drink = state.weightedDrinks.find(d => d.id === drinkId);
    if (drink) {
        let val = parseFloat(value);
        if (isNaN(val) || val < 0) val = 0;
        if (val > drink.initialWeight) {
            val = drink.initialWeight;
            document.getElementById(`input-wgt-${drinkId}`).value = val;
            showToast(`⚠️ الوزن المتبقي لا يمكن أن يتخطى الوزن الابتدائي الصباحي (${drink.initialWeight} كجم)`, 'warning');
        }
        drink.remainingWeight = val;
        saveStateToLocalStorage();
    }
}

/* ==========================================================================
   العمليات الحسابية للحصيلة المالية
   ========================================================================== */

function calculateFinancials() {
    let totalRevenue = 0;
    let totalCost = 0;
    let details = [];
    let validationError = false;

    // 1. حساب السلع بالقطعة / الأكياس
    state.countableItems.forEach(item => {
        const initStockVal = item.initialStock || 0;
        const remaining = item.remainingStock !== undefined ? item.remainingStock : initStockVal;
        
        if (remaining > initStockVal) {
            showToast(`❌ خطأ: السلعة (${item.name}) المتبقي منها أكبر من الكمية الصباحية!`, 'danger');
            validationError = true;
            return;
        }

        const sold = initStockVal - remaining;
        const revenue = sold * (item.price || 0);
        const cost = sold * (item.cost || 0);

        totalRevenue += revenue;
        totalCost += cost;

        if (sold > 0) {
            details.push({
                name: item.name,
                soldCount: `${sold} وحدة`,
                revenue: revenue
            });
        }
    });

    if (validationError) return;

    // 2. حساب المشروبات بالموزون (القهوة)
    state.weightedDrinks.forEach(drink => {
        const initWeightVal = drink.initialWeight || 0;
        const remaining = drink.remainingWeight !== undefined ? drink.remainingWeight : initWeightVal;
        
        if (remaining > initWeightVal) {
            showToast(`❌ خطأ: المادة (${drink.name}) الوزن المتبقي منها أكبر من وزن البداية!`, 'danger');
            validationError = true;
            return;
        }

        const consumedWeight = initWeightVal - remaining;
        const cupsSold = Math.round(consumedWeight * (drink.yieldStandard || 0));
        const revenue = cupsSold * (drink.cupPrice || 0);
        const cost = cupsSold * (drink.cupCost || 0);

        totalRevenue += revenue;
        totalCost += cost;

        if (cupsSold > 0) {
            details.push({
                name: drink.name,
                soldCount: `${cupsSold} كوب (المستهلك: ${consumedWeight.toFixed(3)} كجم | المتبقي: ${remaining.toFixed(3)} كجم)`,
                revenue: revenue
            });
        }
    });

    if (validationError) return;

    const netProfit = totalRevenue - totalCost;

    // حفظ الحسابات الحالية محلياً كمسودة لحفظها في الأرشيف عند الطلب
    currentCalculation = {
        revenue: totalRevenue,
        cost: totalCost,
        profit: netProfit,
        details: details
    };

    // إعادة تفعيل زر الأرشفة وتحديث نصه
    const archiveBtn = document.getElementById("archive-day-btn");
    if (archiveBtn) {
        archiveBtn.removeAttribute("disabled");
        archiveBtn.innerText = "💾 حفظ وأرشفة حصيلة اليوم في السجل التاريخي";
        archiveBtn.className = "btn btn-success btn-large";
    }

    // رندرة النتائج في لوحة الحصيلة المالية
    document.getElementById("dashboard-revenue").innerText = `${totalRevenue.toFixed(2)} دينار`;
    document.getElementById("dashboard-cost").innerText = `${totalCost.toFixed(2)} دينار`;
    
    const profitEl = document.getElementById("dashboard-profit");
    const profitContainer = document.getElementById("dashboard-profit-container");
    
    profitEl.innerText = `${netProfit.toFixed(2)} دينار`;

    if (netProfit >= 0) {
        profitContainer.className = "metric-card profit-metric profit-positive";
    } else {
        profitContainer.className = "metric-card profit-metric profit-negative";
    }

    const reportBody = document.getElementById("sales-report-body");
    reportBody.innerHTML = "";

    if (details.length === 0) {
        reportBody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">لم يتم بيع أي منتجات اليوم. قم بتعديل قيم الجرد المتبقي.</td></tr>';
    } else {
        details.forEach(det => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td class="text-right font-bold">${det.name}</td>
                <td class="text-center">${det.soldCount}</td>
                <td class="text-left text-success">${det.revenue.toFixed(2)} دينار</td>
            `;
            reportBody.appendChild(row);
        });
    }

    const dashboard = document.getElementById("financial-dashboard");
    dashboard.style.display = "flex";
    dashboard.scrollIntoView({ behavior: 'smooth' });

    showToast("🎉 تم احتساب حصيلة اليوم بنجاح!", "success");
}

/* ==========================================================================
   تبويب السجل والأرشفة (History Log Tab)
   ========================================================================== */

// أرشفة حصيلة اليوم الحالية وحفظها في السجل
function archiveCurrentDay() {
    if (!currentCalculation) {
        showToast("⚠️ يرجى حساب حصيلة اليوم أولاً قبل محاولة حفظها.", "warning");
        return;
    }

    const today = new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    const archiveEntry = {
        id: "h_" + Date.now(),
        date: today,
        cafeName: state.cafeName,
        managerName: state.managerName,
        revenue: currentCalculation.revenue,
        cost: currentCalculation.cost,
        profit: currentCalculation.profit,
        details: currentCalculation.details
    };

    if (!state.historyLog) state.historyLog = [];
    state.historyLog.push(archiveEntry);
    
    saveStateToLocalStorage();

    // تحديث مظهر زر الأرشفة ليكون غير نشط بعد التخزين
    const archiveBtn = document.getElementById("archive-day-btn");
    if (archiveBtn) {
        archiveBtn.innerText = "تم حفظ وأرشفة اليوم بنجاح ✓";
        archiveBtn.setAttribute("disabled", "disabled");
        archiveBtn.className = "btn btn-secondary btn-large";
    }

    showToast("💾 تم حفظ وأرشفة تقرير اليوم في السجل التاريخي بنجاح!", "success");
    renderHistoryLog();
}

// رندرة سجل الأيام السابقة
function renderHistoryLog() {
    const container = document.getElementById("history-log-list");
    if (!container) return;
    
    container.innerHTML = "";

    if (!state.historyLog || state.historyLog.length === 0) {
        container.innerHTML = '<div class="empty-state">السجل فارغ. قم بحساب حصيلة اليوم وحفظها لتظهر هنا.</div>';
        return;
    }

    // فرز المحفوظات تنازلياً (الأحدث أولاً)
    const sortedHistory = [...state.historyLog].sort((a, b) => b.id.localeCompare(a.id));

    sortedHistory.forEach(entry => {
        const row = document.createElement("div");
        row.className = "audit-row";
        
        const profitClass = entry.profit >= 0 ? "text-success" : "text-danger";

        row.innerHTML = `
            <div class="item-info">
                <span class="item-title" style="font-size: 1rem;">${entry.date}</span>
                <span class="item-meta">المقهى: ${entry.cafeName} | المدير: ${entry.managerName}</span>
                <span class="item-meta font-bold ${profitClass}">صافي الربح: ${entry.profit.toFixed(2)} دينار</span>
            </div>
            <div class="item-control-wrapper" style="gap: 6px;">
                <button class="btn btn-secondary btn-medium" onclick="showHistoryDetails('${entry.id}')">🔍 تفاصيل</button>
                <button class="btn btn-danger btn-medium" onclick="deleteHistoryEntry('${entry.id}')" title="حذف">🗑️</button>
            </div>
        `;
        container.appendChild(row);
    });
}

// فتح نافذة تفاصيل اليوم المؤرشف
function showHistoryDetails(id) {
    const entry = state.historyLog.find(e => e.id === id);
    if (!entry) return;

    const modal = document.getElementById("history-detail-modal");
    document.getElementById("history-modal-title").innerText = `تفاصيل يوم: ${entry.date}`;
    
    const profitClass = entry.profit >= 0 ? "text-success" : "text-danger";

    let html = `
        <div style="font-size: 0.9rem; display: flex; flex-direction: column; gap: 8px;">
            <p><strong>🏪 المقهى:</strong> ${entry.cafeName}</p>
            <p><strong>👤 المدير المسؤول:</strong> ${entry.managerName}</p>
            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 8px 0;">
            <p><strong>💵 إجمالي المداخيل:</strong> ${entry.revenue.toFixed(2)} دينار</p>
            <p><strong>💸 إجمالي التكلفة:</strong> ${entry.cost.toFixed(2)} دينار</p>
            <p class="${profitClass}"><strong>📈 صافي الربح:</strong> ${entry.profit.toFixed(2)} دينار</p>
            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 8px 0;">
            <p><strong>📝 مبيعات المنتجات بالتفصيل:</strong></p>
            <ul style="list-style-type: none; padding-right: 12px; display: flex; flex-direction: column; gap: 4px;">
    `;

    if (entry.details && entry.details.length > 0) {
        entry.details.forEach(det => {
            html += `<li>• <strong>${det.name}:</strong> تم بيع ${det.soldCount} | الإيراد المتولد: ${det.revenue.toFixed(2)} دينار</li>`;
        });
    } else {
        html += `<li>لم تسجل مبيعات في هذا اليوم.</li>`;
    }

    html += `
            </ul>
        </div>
    `;

    document.getElementById("history-modal-body").innerHTML = html;
    
    // ربط زر النسخ في المودال بنسخ هذا التقرير المؤرشف بالتحديد
    const copyBtn = document.getElementById("history-modal-copy-btn");
    copyBtn.onclick = () => {
        copyHistoryText(entry);
    };

    modal.style.display = "flex";
}

// إغلاق مودال تفاصيل السجل
function closeHistoryModal() {
    document.getElementById("history-detail-modal").style.display = "none";
}

// نسخ التقرير المؤرشف المنسق للحافظة
function copyHistoryText(entry) {
    let text = `📊 تقرير الحصيلة المؤرشفة 📊\n`;
    text += `🏪 المقهى: ${entry.cafeName}\n`;
    text += `👤 المدير المسؤول: ${entry.managerName}\n`;
    text += `📅 التاريخ: ${entry.date}\n`;
    text += `--------------------------------------------------\n`;
    text += `💰 إجمالي المداخيل: ${entry.revenue.toFixed(2)} دينار\n`;
    text += `📉 إجمالي التكاليف: ${entry.cost.toFixed(2)} دينار\n`;
    text += `💵 صافي أرباح اليوم: ${entry.profit.toFixed(2)} دينار\n`;
    text += `--------------------------------------------------\n\n`;
    
    if (entry.details && entry.details.length > 0) {
        entry.details.forEach(det => {
            text += `  • ${det.name}: بيع ${det.soldCount} | الإيراد: ${det.revenue.toFixed(2)} دينار\n`;
        });
    }
    text += `--------------------------------------------------\n`;
    text += `تم تصدير التقرير المؤرشف عبر تطبيق "مدير القهوة" للمدير: ${entry.managerName}`;

    navigator.clipboard.writeText(text).then(() => {
        showToast("📋 تم نسخ التقرير المؤرشف للحافظة بنجاح!", "success");
    }).catch(err => {
        showToast("⚠️ عذراً، فشل نسخ التقرير تلقائياً.", "warning");
    });
}

// حذف تقرير مؤرشف من السجل
function deleteHistoryEntry(id) {
    const entry = state.historyLog.find(e => e.id === id);
    if (!entry) return;

    if (confirm(`هل أنت متأكد من حذف تقرير يوم: ${entry.date} نهائياً من السجل؟`)) {
        const index = state.historyLog.findIndex(e => e.id === id);
        if (index > -1) {
            state.historyLog.splice(index, 1);
            saveStateToLocalStorage();
            renderHistoryLog();
            showToast("🗑️ تم حذف التقرير من السجل بنجاح!", "warning");
        }
    }
}

/* ==========================================================================
   تبويب الإعدادات والتهيئة (Settings & Configuration Tab)
   ========================================================================== */

function renderSettingsLists() {
    const countableTbody = document.getElementById("settings-countable-tbody");
    countableTbody.innerHTML = "";

    if (state.countableItems.length === 0) {
        countableTbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">لا توجد سلع مضافة حالياً.</td></tr>';
    } else {
        state.countableItems.forEach(item => {
            const tr = document.createElement("tr");
            
            const costVal = item.cost || 0;
            const priceVal = item.price || 0;
            const initStockVal = item.initialStock || 0;

            tr.innerHTML = `
                <td class="text-right font-bold">${item.name}</td>
                <td class="text-center">${costVal.toFixed(2)} دينار</td>
                <td class="text-center">${priceVal.toFixed(2)} دينار</td>
                <td class="text-center">${initStockVal}</td>
                <td class="text-left">
                    <button class="btn btn-danger btn-medium" onclick="deleteItem('countable', '${item.id}')" title="حذف">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                    </button>
                </td>
            `;
            countableTbody.appendChild(tr);
        });
    }

    const weightedTbody = document.getElementById("settings-weighted-tbody");
    weightedTbody.innerHTML = "";

    if (state.weightedDrinks.length === 0) {
        weightedTbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">لا توجد مشروبات مضافة حالياً.</td></tr>';
    } else {
        state.weightedDrinks.forEach(drink => {
            const tr = document.createElement("tr");
            
            const rawCostVal = drink.rawCost || 0;
            const cupCostVal = drink.cupCost || 0;
            const cupPriceVal = drink.cupPrice || 0;
            const initWeightVal = drink.initialWeight || 0;
            const yieldVal = drink.yieldStandard || 0;

            tr.innerHTML = `
                <td class="text-right font-bold">${drink.name}</td>
                <td class="text-center">${rawCostVal.toFixed(2)} دينار</td>
                <td class="text-center text-danger font-bold">${cupCostVal.toFixed(2)} دينار</td>
                <td class="text-center">${cupPriceVal.toFixed(2)} دينار</td>
                <td class="text-center">${initWeightVal.toFixed(3)} كجم</td>
                <td class="text-center">${yieldVal} كوب</td>
                <td class="text-left">
                    <button class="btn btn-danger btn-medium" onclick="deleteItem('weighted', '${drink.id}')" title="حذف">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                    </button>
                </td>
            `;
            weightedTbody.appendChild(tr);
        });
    }
}

function deleteItem(type, id) {
    if (type === 'countable') {
        const itemIndex = state.countableItems.findIndex(i => i.id === id);
        if (itemIndex > -1) {
            const name = state.countableItems[itemIndex].name;
            state.countableItems.splice(itemIndex, 1);
            showToast(`🗑️ تم حذف السلعة "${name}"`, 'warning');
        }
    } else {
        const drinkIndex = state.weightedDrinks.findIndex(d => d.id === id);
        if (drinkIndex > -1) {
            const name = state.weightedDrinks[drinkIndex].name;
            state.weightedDrinks.splice(drinkIndex, 1);
            showToast(`🗑️ تم حذف المادة الموزونة "${name}"`, 'warning');
        }
    }

    saveStateToLocalStorage();
    renderSettingsLists();
    renderAuditLists();
}

/* ==========================================================================
   إجراءات الإدارة العامة
   ========================================================================== */

function confirmResetDay() {
    document.getElementById("confirm-modal").style.display = "flex";
}

function closeResetModal() {
    document.getElementById("confirm-modal").style.display = "none";
}

function executeResetDay() {
    state.countableItems.forEach(item => {
        item.remainingStock = item.initialStock;
    });

    state.weightedDrinks.forEach(drink => {
        drink.remainingWeight = drink.initialWeight;
    });

    saveStateToLocalStorage();
    closeResetModal();

    document.getElementById("financial-dashboard").style.display = "none";

    renderAuditLists();
    showToast("🔁 تم تصفير قيم اليوم وبدء يوم جديد بنجاح!", "success");
}

function exportReport() {
    const today = new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    let totalRevenue = 0;
    let totalCost = 0;
    let countableDetailsText = "";
    let weightedDetailsText = "";

    state.countableItems.forEach(item => {
        const initStockVal = item.initialStock || 0;
        const remaining = item.remainingStock !== undefined ? item.remainingStock : initStockVal;
        const sold = initStockVal - remaining;
        if (sold > 0) {
            const rev = sold * (item.price || 0);
            const cost = sold * (item.cost || 0);
            totalRevenue += rev;
            totalCost += cost;
            countableDetailsText += `  • ${item.name}: بيع ${sold} وحدة | الإيراد: ${rev.toFixed(2)} دينار | التكلفة: ${cost.toFixed(2)} دينار\n`;
        }
    });

    state.weightedDrinks.forEach(drink => {
        const initWeightVal = drink.initialWeight || 0;
        const remaining = drink.remainingWeight !== undefined ? drink.remainingWeight : initWeightVal;
        const consumedWeight = initWeightVal - remaining;
        const cupsSold = Math.round(consumedWeight * (drink.yieldStandard || 0));
        
        if (cupsSold > 0) {
            const rev = cupsSold * (drink.cupPrice || 0);
            const cost = cupsSold * (drink.cupCost || 0);
            totalRevenue += rev;
            totalCost += cost;
            weightedDetailsText += `  • ${drink.name}: بيع ${cupsSold} كوب (المستهلك: ${consumedWeight.toFixed(3)} كجم | المتبقي: ${remaining.toFixed(3)} كجم) | الإيراد: ${rev.toFixed(2)} دينار | التكلفة: ${cost.toFixed(2)} دينار\n`;
        }
    });

    const netProfit = totalRevenue - totalCost;

    let reportText = `📊 تقرير الحصيلة المالية والتدقيق اليومي للمقهى 📊\n`;
    reportText += `🏪 المقهى: ${state.cafeName}\n`;
    reportText += `👤 المدير المسؤول: ${state.managerName}\n`;
    reportText += `📅 التاريخ: ${today}\n`;
    reportText += `--------------------------------------------------\n`;
    reportText += `💰 إجمالي المداخيل (الإيرادات): ${totalRevenue.toFixed(2)} دينار\n`;
    reportText += `📉 إجمالي التكاليف (المشتريات): ${totalCost.toFixed(2)} دينار\n`;
    reportText += `💵 صافي أرباح اليوم: ${netProfit.toFixed(2)} دينار\n`;
    reportText += `--------------------------------------------------\n\n`;

    if (countableDetailsText) {
        reportText += `📦 السلع والأكياس المباعة بالقطعة:\n${countableDetailsText}\n`;
    }

    if (weightedDetailsText) {
        reportText += `☕ مشروبات البن والوزن:\n${weightedDetailsText}\n`;
    }

    if (!countableDetailsText && !weightedDetailsText) {
        reportText += `⚠️ لم يتم رصد أي عمليات بيع أو استهلاك لهذا اليوم.\n`;
    }

    reportText += `--------------------------------------------------\n`;
    reportText += `تم إنشاء هذا التقرير وتصديره عبر تطبيق "مدير القهوة" تحت إشراف المدير: ${state.managerName}`;

    navigator.clipboard.writeText(reportText).then(() => {
        showToast("📋 تم نسخ التقرير المالي المنسق إلى الحافظة بنجاح!", "success");
    }).catch(err => {
        console.error("فشل النسخ للحافظة: ", err);
        showToast("⚠️ عذراً، فشل نسخ التقرير تلقائياً.", "warning");
    });
}

function showToast(message, type = 'success') {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.innerText = message;
    
    if (type === 'success') {
        toast.style.borderColor = "var(--color-success)";
    } else if (type === 'warning') {
        toast.style.borderColor = "var(--color-warning)";
    } else if (type === 'danger') {
        toast.style.borderColor = "var(--color-danger)";
    }

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}
