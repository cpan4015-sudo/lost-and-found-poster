/* ============================================
   Lost & Found Poster Generator - App Logic (AI版)
   ============================================ */

(function() {
    'use strict';

    // ---- Categories ----
    const CATEGORIES = [
        { id: 'bottle', name: '水杯/水壶', icon: '☕' },
        { id: 'keys', name: '钥匙', icon: '🔑' },
        { id: 'phone', name: '手机', icon: '📱' },
        { id: 'clothing', name: '衣物', icon: '👕' },
        { id: 'bag', name: '包/背包', icon: '🎒' },
        { id: 'wallet', name: '钱包', icon: '👛' },
        { id: 'gear', name: '攀岩装备', icon: '🧗' },
        { id: 'headphones', name: '耳机', icon: '🎧' },
        { id: 'jewelry', name: '首饰', icon: '💍' },
        { id: 'towel', name: '毛巾', icon: '🧣' },
        { id: 'watch', name: '手表', icon: '⌚' },
        { id: 'other', name: '其他', icon: '📦' },
    ];

    // ---- Default Stores ----
    const DEFAULT_STORES = [
        { id: 'huafaguan', name: '香蕉攀岩·华发馆', address: '', phone: '' },
    ];

    // ---- Poster Config ----
    const POSTER = {
        width: 750,
        height: 1060,
        scale: 2,
        padding: 48,
        imageMaxH: 440,
    };

    // ---- State ----
    let state = {
        stores: [],
        selectedStoreId: null,
        uploadedImage: null,
        uploadedDataUrl: null,
        selectedCategory: null,
        aiResult: null,
    };

    // ---- DOM ----
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);
    const dom = {};

    function cacheDom() {
        dom.storeSelect   = $('#storeSelect');
        dom.manageStoreBtn = $('#manageStoreBtn');
        dom.uploadZone    = $('#uploadZone');
        dom.fileInput     = $('#fileInput');
        dom.recognizingImg = $('#recognizingImg');
        dom.previewImg    = $('#previewImg');
        dom.itemName      = $('#itemName');
        dom.categoryGrid  = $('#categoryGrid');
        dom.itemNotes     = $('#itemNotes');
        dom.generateBtn   = $('#generateBtn');
        dom.posterContainer = $('#posterContainer');
        dom.saveBtn       = $('#saveBtn');
        dom.editBtn       = $('#editBtn');
        dom.newBtn        = $('#newBtn');
        dom.aiResultBanner = $('#aiResultBanner');
        dom.clearAiBtn    = $('#clearAiBtn');
        dom.stepUpload      = $('#stepUpload');
        dom.stepRecognizing = $('#stepRecognizing');
        dom.stepEdit        = $('#stepEdit');
        dom.stepResult      = $('#stepResult');
        dom.storeModal    = $('#storeModal');
        dom.closeStoreModal = $('#closeStoreModal');
        dom.storeList     = $('#storeList');
        dom.formTitle     = $('#formTitle');
        dom.storeName     = $('#storeName');
        dom.storeAddr     = $('#storeAddr');
        dom.storePhone    = $('#storePhone');
        dom.editStoreId   = $('#editStoreId');
        dom.saveStoreBtn  = $('#saveStoreBtn');
        dom.settingsBtn   = $('#settingsBtn');
        dom.settingsModal = $('#settingsModal');
        dom.closeSettingsBtn = $('#closeSettingsBtn');
        dom.apiKeyInput   = $('#apiKeyInput');
        dom.saveApiKeyBtn = $('#saveApiKeyBtn');
        dom.toast         = $('#toast');
    }

    // ---- Utils ----
    function uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function showToast(msg, dur) {
        dur = dur || 2000;
        var t = dom.toast;
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._t);
        t._t = setTimeout(function() { t.classList.remove('show'); }, dur);
    }

    function showStep(el) {
        var steps = [dom.stepUpload, dom.stepRecognizing, dom.stepEdit, dom.stepResult];
        steps.forEach(function(s) { s.classList.remove('active'); });
        void el.offsetWidth;
        el.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function getStore(id) {
        return state.stores.find(function(s) { return s.id === id; });
    }

    function formatDate(d) {
        var w = ['日','一','二','三','四','五','六'];
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return {
            full: d.getFullYear() + '年' + m + '月' + day + '日',
            weekday: '星期' + w[d.getDay()],
            short: d.getFullYear() + '.' + m + '.' + day
        };
    }

    function escHtml(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    // ---- AI Recognition Prompt ----
    var RECOGNIZE_PROMPT = '\u4F60\u662F\u4E00\u4E2A\u5931\u7269\u62DB\u9886\u7269\u54C1\u8BC6\u522B\u52A9\u624B\u3002\u8BF7\u4ED4\u7EC6\u89C2\u5BDF\u8FD9\u5F20\u7167\u7247\uFF0C\u8BC6\u522B\u5176\u4E2D\u7684\u4E3B\u8981\u7269\u54C1\u3002\n\n\u8BF7\u4E25\u683C\u6309\u4EE5\u4E0BJSON\u683C\u5F0F\u8FD4\u56DE\uFF08\u4E0D\u8981\u6DFB\u52A0markdown\u6807\u8BB0\u3001\u4E0D\u8981\u6DFB\u52A0\u4EFB\u4F55\u5176\u4ED6\u6587\u5B57\uFF0C\u53EA\u8FD4\u56DE\u7EAFJSON\uFF09\uFF1A\n{"name":"\u7269\u54C1\u540D\u79F0","category_id":"\u5206\u7C7BID","description":"\u7B80\u8981\u7279\u5F81\u63CF\u8FF0"}\n\n\u5206\u7C7BID\u53EF\u9009\u503C\uFF1A\nbottle=\u6C34\u676F/\u6C34\u58F6, keys=\u94A5\u5319, phone=\u624B\u673A, clothing=\u8863\u7269\u5916\u5957\u5E3D\u5B50, bag=\u5305\u80CC\u5305, wallet=\u94B1\u5305\u5361\u5305, gear=\u6500\u5CA9\u88C5\u5907\u9541\u7C89\u888B\u5B89\u5168\u5E26, headphones=\u8033\u673A\u5145\u7535\u7EBF, jewelry=\u9996\u9970\u624B\u8868\u624B\u94FE, towel=\u6BDB\u5DFE\u6D74\u5DFE, other=\u5176\u4ED6\n\n\u7269\u54C1\u540D\u79F0\u8981\u6C42\uFF1A\u7B80\u6D01\u5177\u4F53\uFF0C\u5305\u542B\u989C\u8272\u548C\u5173\u952E\u7279\u5F81\uFF0C\u5982\u201C\u84DD\u8272\u4FDD\u6E29\u676F\u201D\u3001\u201C\u9ED1\u8272\u5361\u5305\u201D\u3001\u201C\u7070\u8272\u8FD0\u52A8\u5E3D\u201D\n\u7279\u5F81\u63CF\u8FF0\u8981\u6C42\uFF1A15-30\u5B57\uFF0C\u63CF\u8FF0\u7269\u54C1\u5916\u89C2\u7279\u5F81\uFF0C\u5982\u201C\u84DD\u8272\u4E0D\u9508\u94A2\u4FDD\u6E29\u676F\uFF0C\u676F\u8EAB\u6709\u8F7B\u5FAE\u78E8\u635F\uFF0C\u65E0\u6302\u7EF3\u201D';
    var DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';

    // ---- API Key Management ----
    function getApiKey() {
        return localStorage.getItem('laf_api_key') || '';
    }

    function setApiKey(key) {
        if (key && key.trim()) {
            localStorage.setItem('laf_api_key', key.trim());
            showToast('API Key \u5DF2\u4FDD\u5B58');
            return true;
        }
        return false;
    }

    // ================================================
    //  AI Recognition — calls DashScope directly
    // ================================================

    async function recognizeImage(dataUrl) {
        var apiKey = getApiKey();
        if (!apiKey) {
            throw new Error('NO_API_KEY');
        }

        try {
            var res = await fetch(DASHSCOPE_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + apiKey,
                },
                body: JSON.stringify({
                    model: 'qwen-vl-plus',
                    messages: [
                        {
                            role: 'user',
                            content: [
                                { type: 'image_url', image_url: { url: dataUrl } },
                                { type: 'text', text: RECOGNIZE_PROMPT },
                            ],
                        },
                    ],
                    max_tokens: 300,
                    temperature: 0.1,
                    response_format: { type: 'json_object' },
                }),
            });

            if (!res.ok) {
                var errText = await res.text();
                throw new Error('HTTP ' + res.status + ': ' + errText.slice(0, 200));
            }

            var data = await res.json();
            var content = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content || '' : '';

            // Parse JSON from response (handle markdown wrapping)
            var result;
            try {
                result = JSON.parse(content);
            } catch (e) {
                var jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
                if (jsonMatch) {
                    result = JSON.parse(jsonMatch[1].trim());
                } else {
                    var objMatch = content.match(/\{[\s\S]*\}/);
                    if (objMatch) {
                        result = JSON.parse(objMatch[0]);
                    } else {
                        throw new Error('\u65E0\u6CD5\u89E3\u6790AI\u54CD\u5E94');
                    }
                }
            }

            // Validate
            if (!result.name) result.name = '\u672A\u77E5\u7269\u54C1';
            var validCats = ['bottle','keys','phone','clothing','bag','wallet','gear','headphones','jewelry','towel','other'];
            if (!result.category_id || validCats.indexOf(result.category_id) === -1) {
                result.category_id = 'other';
            }

            return {
                name: result.name,
                category_id: result.category_id,
                description: result.description || '',
            };
        } catch (err) {
            console.error('AI recognition failed:', err);
            throw err;
        }
    }

    async function onImageUploaded(file) {
        if (!file || !file.type.startsWith('image/')) {
            showToast('请选择图片文件');
            return;
        }
        if (file.size > 20 * 1024 * 1024) {
            showToast('图片不能超过 20MB');
            return;
        }

        var reader = new FileReader();
        reader.onload = function(e) {
            var dataUrl = e.target.result;
            state.uploadedDataUrl = dataUrl;

            var img = new Image();
            img.onload = function() {
                state.uploadedImage = img;
                // Always try AI recognition first
                dom.recognizingImg.src = dataUrl;
                showStep(dom.stepRecognizing);

                recognizeImage(dataUrl)
                    .then(function(result) {
                        if (result && result.name) {
                            state.aiResult = result;
                            applyAiResult(result);
                            dom.aiResultBanner.style.display = 'flex';
                        } else {
                            state.aiResult = null;
                            dom.aiResultBanner.style.display = 'none';
                        }
                        dom.previewImg.src = dataUrl;
                        showStep(dom.stepEdit);
                    })
                    .catch(function(err) {
                        // AI failed — let user fill manually
                        state.aiResult = null;
                        dom.aiResultBanner.style.display = 'none';
                        dom.previewImg.src = dataUrl;

                        if (err && err.message === 'NO_API_KEY') {
                            showToast('\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u914D\u7F6E API Key', 3000);
                        } else {
                            showToast('AI\u8BC6\u522B\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u586B\u5199', 3000);
                        }
                        showStep(dom.stepEdit);
                        dom.itemName.focus();
                    });
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    }

    function applyAiResult(result) {
        if (result.name) {
            dom.itemName.value = result.name;
        }
        if (result.category_id) {
            var cat = CATEGORIES.find(function(c) { return c.id === result.category_id; });
            if (cat) {
                selectCategory(cat.id);
            } else {
                selectCategory('other');
            }
        }
        if (result.description) {
            dom.itemNotes.value = result.description;
        }
    }

    // ================================================
    //  Store Management
    // ================================================

    function loadStores() {
        try {
            var saved = localStorage.getItem('laf_stores');
            state.stores = saved ? JSON.parse(saved) : DEFAULT_STORES.slice();
        } catch (e) {
            state.stores = DEFAULT_STORES.slice();
        }
        var savedId = localStorage.getItem('laf_selected_store');
        if (savedId && getStore(savedId)) {
            state.selectedStoreId = savedId;
        }
    }

    function saveStores() {
        localStorage.setItem('laf_stores', JSON.stringify(state.stores));
        localStorage.setItem('laf_selected_store', state.selectedStoreId || '');
    }

    function renderStoreSelector() {
        var sel = dom.storeSelect;
        sel.innerHTML = '';
        if (state.stores.length === 0) {
            sel.innerHTML = '<option value="">请添加门店</option>';
        } else {
            state.stores.forEach(function(s) {
                var opt = document.createElement('option');
                opt.value = s.id;
                opt.textContent = s.name;
                if (s.id === state.selectedStoreId) opt.selected = true;
                sel.appendChild(opt);
            });
        }
    }

    function renderStoreList() {
        var list = dom.storeList;
        if (state.stores.length === 0) {
            list.innerHTML = '<div class="empty-state">暂无门店，请添加</div>';
            return;
        }
        list.innerHTML = '';
        state.stores.forEach(function(s) {
            var item = document.createElement('div');
            item.className = 'store-item' + (s.id === state.selectedStoreId ? ' selected-store' : '');
            var detail = [s.address, s.phone].filter(Boolean).join(' · ') || '暂无详细信息';
            item.innerHTML =
                '<div class="store-info">' +
                    '<div class="store-name">' + escHtml(s.name) + '</div>' +
                    '<div class="store-detail">' + escHtml(detail) + '</div>' +
                '</div>' +
                '<div class="store-actions">' +
                    '<button class="btn-edit" data-id="' + s.id + '" title="编辑">✏️</button>' +
                    '<button class="btn-delete" data-id="' + s.id + '" title="删除">🗑️</button>' +
                '</div>';
            list.appendChild(item);
        });
        list.querySelectorAll('.btn-edit').forEach(function(b) {
            b.addEventListener('click', function() { openStoreEditor(this.dataset.id); });
        });
        list.querySelectorAll('.btn-delete').forEach(function(b) {
            b.addEventListener('click', function() { deleteStore(this.dataset.id); });
        });
    }

    function openStoreEditor(editId) {
        dom.editStoreId.value = editId || '';
        if (editId) {
            var s = getStore(editId);
            dom.formTitle.textContent = '编辑门店';
            dom.storeName.value = s.name;
            dom.storeAddr.value = s.address || '';
            dom.storePhone.value = s.phone || '';
            dom.saveStoreBtn.textContent = '保存修改';
        } else {
            dom.formTitle.textContent = '添加门店';
            dom.storeName.value = '';
            dom.storeAddr.value = '';
            dom.storePhone.value = '';
            dom.saveStoreBtn.textContent = '添加';
        }
        dom.storeModal.classList.remove('hidden');
    }

    function deleteStore(id) {
        var s = getStore(id);
        if (!s) return;
        if (!confirm('\u786E\u5B9A\u5220\u9664\u300C' + s.name + '\u300D\uFF1F')) return;
        state.stores = state.stores.filter(function(x) { return x.id !== id; });
        if (state.selectedStoreId === id) {
            state.selectedStoreId = state.stores.length > 0 ? state.stores[0].id : null;
        }
        saveStores();
        renderStoreSelector();
        renderStoreList();
        showToast('\u5DF2\u5220\u9664');
    }

    function saveStore() {
        var name = dom.storeName.value.trim();
        var addr = dom.storeAddr.value.trim();
        var phone = dom.storePhone.value.trim();
        var editId = dom.editStoreId.value;

        if (!name) { showToast('\u8BF7\u8F93\u5165\u95E8\u5E97\u540D\u79F0'); dom.storeName.focus(); return; }

        if (editId) {
            var s = getStore(editId);
            if (s) { s.name = name; s.address = addr; s.phone = phone; }
            showToast('\u5DF2\u66F4\u65B0');
        } else {
            var ns = { id: uid(), name: name, address: addr, phone: phone };
            state.stores.push(ns);
            state.selectedStoreId = ns.id;
            showToast('\u5DF2\u6DFB\u52A0');
        }
        saveStores();
        renderStoreSelector();
        renderStoreList();
        dom.storeModal.classList.add('hidden');
    }

    // ================================================
    //  Categories
    // ================================================

    function renderCategories() {
        var grid = dom.categoryGrid;
        grid.innerHTML = '';
        CATEGORIES.forEach(function(cat) {
            var btn = document.createElement('button');
            btn.className = 'category-btn';
            btn.dataset.id = cat.id;
            btn.innerHTML = '<span class="cat-icon">' + cat.icon + '</span><span>' + cat.name + '</span>';
            btn.addEventListener('click', function() { selectCategory(cat.id); });
            grid.appendChild(btn);
        });
    }

    function selectCategory(id) {
        state.selectedCategory = id;
        dom.categoryGrid.querySelectorAll('.category-btn').forEach(function(b) {
            b.classList.toggle('selected', b.dataset.id === id);
        });
    }

    // ================================================
    //  Poster Generation
    // ================================================

    function generatePoster() {
        if (!state.uploadedImage) { showToast('\u8BF7\u5148\u4E0A\u4F20\u7167\u7247'); return; }
        if (!state.selectedStoreId) { showToast('\u8BF7\u5148\u9009\u62E9\u95E8\u5E97'); return; }

        var name = dom.itemName.value.trim();
        if (!name) { showToast('\u8BF7\u8F93\u5165\u7269\u54C1\u540D\u79F0'); dom.itemName.focus(); return; }

        var notes = dom.itemNotes.value.trim();
        var category = CATEGORIES.find(function(c) { return c.id === state.selectedCategory; });
        var store = getStore(state.selectedStoreId);

        var canvas = document.createElement('canvas');
        var S = POSTER.scale;
        var W = POSTER.width * S;
        var H = POSTER.height * S;
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');
        var pad = POSTER.padding * S;

        // 1. Background
        drawBg(ctx, W, H, S);

        // 2. Header
        drawHeader(ctx, W, S, pad);

        // 3. Item image
        var imgBottom = drawItemImage(ctx, state.uploadedImage, W, S, pad);

        // 4. Info
        var curY = imgBottom + 20 * S;
        curY = drawItemInfo(ctx, name, category, W, S, pad, curY);

        // 5. Notes
        if (notes) {
            curY = drawNotes(ctx, notes, W, S, pad, curY);
        }

        // 6. Footer
        drawFooter(ctx, store, W, H, S);

        canvas.toBlob(function(blob) {
            if (!blob) { showToast('\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5'); return; }
            var url = URL.createObjectURL(blob);
            dom.posterContainer.innerHTML = '';
            var img = document.createElement('img');
            img.src = url;
            dom.posterContainer.appendChild(img);
            showStep(dom.stepResult);
        }, 'image/jpeg', 0.95);
    }

    // ---- Drawing helpers ----

    function drawBg(ctx, W, H, S) {
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#FFF9E6');
        g.addColorStop(1, '#FFF0CC');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 0.025;
        ctx.fillStyle = '#FF9500';
        for (var x = 0; x < W; x += 28 * S) {
            for (var y = 0; y < H; y += 28 * S) {
                ctx.beginPath();
                ctx.arc(x, y, 1.2 * S, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;
    }

    function drawHeader(ctx, W, S, pad) {
        var date = formatDate(new Date());
        ctx.fillStyle = '#FF9500';
        ctx.font = '700 ' + (17 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('LOST & FOUND', pad, pad);

        ctx.fillStyle = '#1A1A1A';
        ctx.font = '700 ' + (27 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText('\u5931\u7269\u62DB\u9886', pad, pad + 25 * S);

        ctx.fillStyle = '#999';
        ctx.font = '500 ' + (12.5 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(date.short + '  ' + date.weekday, W - pad, pad + 10 * S);
        ctx.textAlign = 'left';

        var ly = pad + 68 * S;
        var lg = ctx.createLinearGradient(pad, 0, W - pad, 0);
        lg.addColorStop(0, '#FF9500');
        lg.addColorStop(0.4, '#FFE0A0');
        lg.addColorStop(1, 'rgba(255,224,160,0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 2 * S;
        ctx.beginPath();
        ctx.moveTo(pad, ly);
        ctx.lineTo(W - pad, ly);
        ctx.stroke();
    }

    function drawItemImage(ctx, img, W, S, pad) {
        var y = pad + 88 * S;
        var availW = W - pad * 2;
        var maxH = POSTER.imageMaxH * S;
        var ratio = img.width / img.height;
        var dw, dh;
        if (ratio > availW / maxH) {
            dw = availW;
            dh = availW / ratio;
        } else {
            dh = Math.min(maxH, img.height * S);
            dw = dh * ratio;
        }
        var x = (W - dw) / 2;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.07)';
        ctx.shadowBlur = 18 * S;
        ctx.shadowOffsetY = 6 * S;
        rrect(ctx, x, y, dw, dh, 14 * S);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.restore();

        ctx.save();
        rrect(ctx, x, y, dw, dh, 14 * S);
        ctx.clip();
        ctx.drawImage(img, x, y, dw, dh);
        ctx.restore();

        ctx.save();
        rrect(ctx, x, y, dw, dh, 14 * S);
        ctx.strokeStyle = 'rgba(255,149,0,0.25)';
        ctx.lineWidth = 2 * S;
        ctx.stroke();
        ctx.restore();

        return y + dh;
    }

    function drawItemInfo(ctx, name, category, W, S, pad, y) {
        if (category) {
            var text = category.icon + ' ' + category.name;
            ctx.font = '600 ' + (13 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            var tw = ctx.measureText(text).width + 18 * S;
            var th = 28 * S;
            ctx.save();
            rrect(ctx, pad, y, tw, th, th / 2);
            ctx.fillStyle = 'rgba(255,149,0,0.1)';
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#FF9500';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, pad + 9 * S, y + th / 2 + 1 * S);
            ctx.textBaseline = 'top';
            y += th + 10 * S;
        }

        ctx.fillStyle = '#1A1A1A';
        ctx.font = '700 ' + (21 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        var maxW = W - pad * 2;
        var lines = wrapText(ctx, name, maxW);
        lines.forEach(function(l, i) {
            ctx.fillText(l, pad, y + i * 28 * S);
        });
        y += lines.length * 28 * S + 6 * S;
        return y;
    }

    function drawNotes(ctx, notes, W, S, pad, y) {
        ctx.fillStyle = '#FF9500';
        ctx.beginPath();
        ctx.arc(pad, y + 6 * S, 2.5 * S, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#777';
        ctx.font = '400 ' + (13 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        var nx = pad + 14 * S;
        var maxW = W - nx - pad;
        var lines = wrapText(ctx, notes, maxW);
        lines.forEach(function(l, i) {
            ctx.fillText(l, nx, y + i * 20 * S);
        });
        return y + lines.length * 20 * S + 12 * S;
    }

    function drawFooter(ctx, store, W, H, S) {
        if (!store) return;
        var pad = POSTER.padding * S;
        var fh = 120 * S;
        var fy = H - fh;

        ctx.fillStyle = 'rgba(255,149,0,0.05)';
        ctx.fillRect(0, fy, W, fh);

        var lg = ctx.createLinearGradient(pad, 0, W - pad, 0);
        lg.addColorStop(0, 'rgba(255,224,160,0)');
        lg.addColorStop(0.5, '#FFE0A0');
        lg.addColorStop(1, 'rgba(255,224,160,0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 1.5 * S;
        ctx.beginPath();
        ctx.moveTo(pad, fy);
        ctx.lineTo(W - pad, fy);
        ctx.stroke();

        var cy = fy + 20 * S;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        ctx.fillStyle = '#1A1A1A';
        ctx.font = '700 ' + (17 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(store.name, W / 2, cy);

        var details = [store.address, store.phone].filter(Boolean);
        if (details.length > 0) {
            ctx.fillStyle = '#999';
            ctx.font = '400 ' + (12 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            ctx.fillText(details.join('  |  '), W / 2, cy + 26 * S);
        }

        ctx.fillStyle = '#FF9500';
        ctx.font = '600 ' + (13.5 * S) + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText('\u8BF7\u5230\u524D\u53F0\u767B\u8BB0\u8BA4\u9886', W / 2, cy + 52 * S);
    }

    function rrect(ctx, x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function wrapText(ctx, text, maxW) {
        var lines = [];
        var cur = '';
        for (var i = 0; i < text.length; i++) {
            var test = cur + text[i];
            if (ctx.measureText(test).width > maxW && cur.length > 0) {
                lines.push(cur);
                cur = text[i];
            } else {
                cur = test;
            }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    // ================================================
    //  Save / Share
    // ================================================

    async function savePoster() {
        var img = dom.posterContainer.querySelector('img');
        if (!img) return;

        if (navigator.share && navigator.canShare) {
            try {
                var resp = await fetch(img.src);
                var blob = await resp.blob();
                var file = new File([blob], 'lost-and-found.jpg', { type: 'image/jpeg' });
                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: '\u5931\u7269\u62DB\u9886' });
                    return;
                }
            } catch (e) {
                if (e.name === 'AbortError') return;
            }
        }

        var a = document.createElement('a');
        a.href = img.src;
        a.download = '\u5931\u7269\u62DB\u9886_' + new Date().toISOString().slice(0, 10) + '.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('\u5DF2\u4FDD\u5B58');
    }

    // ================================================
    //  Navigation
    // ================================================

    function triggerUpload() {
        dom.fileInput.click();
    }

    function resetToUpload() {
        state.uploadedImage = null;
        state.uploadedDataUrl = null;
        state.selectedCategory = null;
        state.aiResult = null;
        dom.itemName.value = '';
        dom.itemNotes.value = '';
        dom.fileInput.value = '';
        dom.categoryGrid.querySelectorAll('.category-btn').forEach(function(b) { b.classList.remove('selected'); });
        dom.aiResultBanner.style.display = 'none';
        showStep(dom.stepUpload);
    }

    // ================================================
    //  Event Bindings
    // ================================================

    function bindEvents() {
        // Store selector
        dom.storeSelect.addEventListener('change', function() {
            state.selectedStoreId = dom.storeSelect.value || null;
            saveStores();
        });

        // Settings modal
        dom.settingsBtn.addEventListener('click', function() {
            dom.apiKeyInput.value = getApiKey();
            dom.settingsModal.classList.remove('hidden');
        });
        dom.closeSettingsBtn.addEventListener('click', function() {
            dom.settingsModal.classList.add('hidden');
        });
        dom.settingsModal.addEventListener('click', function(e) {
            if (e.target === dom.settingsModal) dom.settingsModal.classList.add('hidden');
        });
        dom.saveApiKeyBtn.addEventListener('click', function() {
            var key = dom.apiKeyInput.value.trim();
            if (!key) {
                showToast('\u8BF7\u8F93\u5165 API Key');
                return;
            }
            if (setApiKey(key)) {
                dom.settingsModal.classList.add('hidden');
            }
        });

        // Store modal
        dom.manageStoreBtn.addEventListener('click', function() { openStoreEditor(); });
        dom.closeStoreModal.addEventListener('click', function() { dom.storeModal.classList.add('hidden'); });
        dom.storeModal.addEventListener('click', function(e) {
            if (e.target === dom.storeModal) dom.storeModal.classList.add('hidden');
        });
        dom.saveStoreBtn.addEventListener('click', saveStore);

        // Upload — click zone
        dom.uploadZone.addEventListener('click', function(e) {
            e.preventDefault();
            triggerUpload();
        });

        // Upload — file input change
        dom.fileInput.addEventListener('change', function(e) {
            if (e.target.files[0]) onImageUploaded(e.target.files[0]);
        });

        // Drag & drop
        dom.uploadZone.addEventListener('dragover', function(e) {
            e.preventDefault();
            dom.uploadZone.classList.add('dragover');
        });
        dom.uploadZone.addEventListener('dragleave', function() {
            dom.uploadZone.classList.remove('dragover');
        });
        dom.uploadZone.addEventListener('drop', function(e) {
            e.preventDefault();
            dom.uploadZone.classList.remove('dragover');
            if (e.dataTransfer.files[0]) onImageUploaded(e.dataTransfer.files[0]);
        });

        // Clear AI result (manual mode)
        dom.clearAiBtn.addEventListener('click', function() {
            state.aiResult = null;
            dom.aiResultBanner.style.display = 'none';
            dom.itemName.value = '';
            dom.itemNotes.value = '';
            dom.categoryGrid.querySelectorAll('.category-btn').forEach(function(b) { b.classList.remove('selected'); });
            dom.itemName.focus();
        });

        // Generate poster
        dom.generateBtn.addEventListener('click', generatePoster);

        // Save / edit / new
        dom.saveBtn.addEventListener('click', savePoster);
        dom.editBtn.addEventListener('click', function() { showStep(dom.stepEdit); });
        dom.newBtn.addEventListener('click', resetToUpload);
    }

    // ================================================
    //  Init
    // ================================================

    function init() {
        cacheDom();
        loadStores();
        renderStoreSelector();
        renderStoreList();
        renderCategories();
        bindEvents();

        if (!state.selectedStoreId && state.stores.length > 0) {
            state.selectedStoreId = state.stores[0].id;
            saveStores();
            renderStoreSelector();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
