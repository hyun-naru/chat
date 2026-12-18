// 스피너 및 채팅 로딩 유틸리티 함수
function showFlowLoading(callback, delay = 400) {
    const chatFlow = document.getElementById('chatFlow');
    if (!chatFlow) {
        if (callback) callback();
        return;
    }
    const existing = chatFlow.querySelector('.flow-loading-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'flow-loading-overlay';
    overlay.innerHTML = '<div class="flow-spinner"></div>';
    chatFlow.appendChild(overlay);

    setTimeout(() => {
        if (overlay) overlay.remove();
        if (typeof callback === 'function') callback();
    }, delay);
}

function showChatLoading() {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    window.hideChatLoading();

    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message received loading-dots';
    loadingDiv.id = 'chatTypingLoading';
    loadingDiv.innerHTML = '<span></span><span></span><span></span>';

    chatMessages.appendChild(loadingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideChatLoading() {
    const loadingDiv = document.getElementById('chatTypingLoading');
    if (loadingDiv) loadingDiv.remove();
}

// 리스트 아코디언 변환 (조회용 .list-btn > div.btn-label 대상, 라디오 선택형은 제외)
let accSeq = 0;
window.initAccordion = function(root) {
    (root || document).querySelectorAll('.list-btn:not(.not-acc) > div.btn-label:not([data-acc])').forEach(function(card) {
        const firstTit = card.querySelector(':scope > .tit');
        if (!firstTit) return;
        card.setAttribute('data-acc', '1');
        card.classList.add('acc-item');

        const id = 'acc' + (++accSeq);
        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'acc-head';
        head.setAttribute('aria-expanded', 'false');
        head.setAttribute('aria-controls', id);

        const panel = document.createElement('div');
        panel.className = 'acc-panel';
        panel.id = id;
        panel.setAttribute('role', 'region');
        const inner = document.createElement('div');
        inner.className = 'acc-inner';
        panel.appendChild(inner);

        Array.from(card.children).forEach(function(el) {
            if (el !== firstTit) inner.appendChild(el);
        });

        head.appendChild(firstTit);
        const arrow = document.createElement('i');
        arrow.className = 'acc-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        head.appendChild(arrow);

        card.appendChild(head);
        card.appendChild(panel);

        head.addEventListener('click', function(e) {
            e.stopPropagation();
            const willOpen = !card.classList.contains('open');
            // 한 번에 하나만 열기 (여러 개 허용하려면 아래 블록 삭제)
            card.parentElement.querySelectorAll('.acc-item.open').forEach(function(o) {
                if (o !== card) {
                    o.classList.remove('open');
                    o.querySelector('.acc-head').setAttribute('aria-expanded', 'false');
                }
            });
            card.classList.toggle('open', willOpen);
            head.setAttribute('aria-expanded', String(willOpen));
        });
    });
};

// 증권번호 복사 (모니터링 결과 REQ-CH-002 카드, 보완건 조회 REQ-CH-024 카드에 삽입)
function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
    }
    return new Promise(function(resolve, reject) {      // http / 구형 브라우저 대비
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-1000px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy') ? resolve() : reject(); }
        catch (err) { reject(err); }
        document.body.removeChild(ta);
    });
}

// 복사 버튼 생성 (공통)
function createCopyBtn(text, label) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-copy';
    btn.setAttribute('aria-label', label || ('증권번호 ' + text + ' 복사'));
    btn.textContent = '복사';
    btn.addEventListener('click', function(e) {
        e.stopPropagation();
        e.preventDefault();          // label 안에 있어도 라디오가 선택되지 않게
        copyText(text).then(function() {
            btn.textContent = '복사됨';
            btn.classList.add('done');
        }).catch(function() {
            btn.textContent = '복사 실패';
        }).finally(function() {
            setTimeout(function() {
                btn.textContent = '복사';
                btn.classList.remove('done');
            }, 1500);
        });
    });
    return btn;
}

window.initCopyPolicyNo = function(root) {
    const scope = root || document;

    // 1) 아코디언 카드: 펼침 영역 맨 위에 '증권번호 : 000 [복사]' 줄 추가
    scope.querySelectorAll('.menu-box .acc-item:not([data-copy])').forEach(function(card) {
        const numEl = card.querySelector('.acc-head .tit > .policy-number');
        const inner = card.querySelector('.acc-inner');
        if (!numEl || !inner) return;
        const no = numEl.textContent.trim();
        card.setAttribute('data-copy', '1');

        const row = document.createElement('span');
        row.className = 'info copy-row';
        row.innerHTML = '<span>증권번호 : </span><span></span>';
        row.lastChild.textContent = no;
        row.appendChild(createCopyBtn(no));
        inner.insertBefore(row, inner.firstChild);
    });

    // 2) 선택 카드(라디오 등): .policy-number2 바로 뒤에 복사 버튼
    scope.querySelectorAll('.menu-box .policy-number2:not([data-copy])').forEach(function(numEl) {
        const no = numEl.textContent.trim();
        if (!no) return;
        numEl.setAttribute('data-copy', '1');
        numEl.insertAdjacentElement('afterend', createCopyBtn(no));
    });

    // 3) 여러 줄 묶음 복사: .info-copy 줄들을 한 번에 복사 (예: 사용인 확인)
    const COPY_WITH_LABEL = true;   // true면 '지점장 : 박하나', falsesms 박하나 처럼 항목명 포함
    scope.querySelectorAll('.menu-box .btn-label:not([data-copy-rows])').forEach(function(card) {
        const rows = card.querySelectorAll('.info-copy');
        if (!rows.length) return;
        card.setAttribute('data-copy-rows', '1');


        const text = Array.from(rows).map(function(row) {
            const kids = Array.from(row.children);                 // span, a 등 종류 상관없이 직계 자식
            const valueEl = kids[kids.length - 1];
            const labelEl = kids.length > 1 ? kids[0] : null;
            const value = (valueEl.textContent || '').replace(/\s+/g, ' ').trim()
                .replace(/\s*\([A-Za-z]?\d+\)\s*$/, '');
            const label = labelEl ? labelEl.textContent.replace(/\s+/g, ' ').trim() : '';
            return COPY_WITH_LABEL && label ? label + ' ' + value : value;
        }).join('\n');

        rows[0].appendChild(createCopyBtn(text, '이름과 휴대폰번호 복사'));
    });
};
// 하단 액션바에 '처음으로' 버튼 삽입 (액션바 없는 단계는 단독 바 생성)
function initHomeButtons() {
    document.querySelectorAll('.menu-box').forEach(function(box) {
        if (box.querySelector('.btn-home')) return;
        const home = document.createElement('button');
        home.type = 'button';
        home.className = 'btn_white l btn-home';
        home.setAttribute('aria-label', '처음 단계로 돌아가기');
        home.innerHTML = '<i class="ico-home" aria-hidden="true"></i><span>처음으로</span>';

        let bar = box.querySelector(':scope > .btn-area.action-btn');
        if (bar) {
            bar.insertBefore(home, bar.firstChild);
        } else {
            bar = document.createElement('div');
            bar.className = 'btn-area action-btn home-only';
            bar.appendChild(home);
            box.appendChild(bar);
        }
    });
}

// 채팅 화면 열기/닫기 (토글 버튼 상태까지 함께 변경)
function setChatOpen(open) {
    const chatLive = document.getElementById('chatLive');
    const btn = document.getElementById('btnToggleFlow');
    if (!chatLive || !btn) return;
    chatLive.classList.toggle('collapsed', !open);
    const wrap = chatLive.closest('.chat-content');          // 채팅이 열리면 하단 액션바 숨김용 표시
    if (wrap) wrap.classList.toggle('chat-open', open);
    btn.classList.toggle('active', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'AI 챗봇 대화 닫기' : 'AI 챗봇 대화 열기');
    btn.textContent = open ? 'AI 챗봇 닫기 ▲' : 'AI 챗봇 열기 ▼';
}

// 선택한 문서 목록 (채팅 전송 시 함께 서버로 보낼 수 있음)
window.selectedDocs = [];
window.getSelectedDocs = function() { return window.selectedDocs.slice(); };

// 검색 조건 select에 따라 입력창 전환 (.chage-inp)
window.initSelSearch = function(root) {
    (root || document).querySelectorAll('.chage-inp:not([data-sel])').forEach(function(wrap) {
        const sel = wrap.querySelector('select');
        const items = wrap.querySelectorAll(':scope > .iptWrap');
        if (!sel || !items.length) return;
        wrap.setAttribute('data-sel', '1');

        sel.selectedIndex = 0;                       // 첫 로드: 증권번호

        function sync() {
            const idx = Math.max(sel.selectedIndex, 0);
            items.forEach(function(item, i) {
                item.classList.toggle('is-off', i !== idx);   // 선택된 것만 보이게
                if (i !== idx) {
                    const ipt = item.querySelector('input.ipt');
                    if (ipt) ipt.value = '';                  // 다른 조건의 입력값은 비움
                }
            });
        }
        $(sel).on('change', sync);
        sync();

        window.addEventListener('load', function() {          // 커스텀 select 표시 갱신
            sel.selectedIndex = 0;
            $(sel).trigger('change');
        });
    });
};

// 선택완료 → 채팅 화면으로 이동하고 선택 문서 안내 메시지 표시
function enterChatWithDocs(docs) {
    window.selectedDocs = docs;
    const chatMessages = document.getElementById('chatMessages');
    setChatOpen(true);
    if (!chatMessages) return;

    const old = chatMessages.querySelector('.docs-notice');   // 다시 선택완료한 경우 이전 안내 교체
    if (old) old.remove();

    const msg = document.createElement('div');
    msg.className = 'message received docs-notice';
    msg.appendChild(document.createTextNode('선택하신 문서 ' + docs.length + '건을 기준으로 답변해 드립니다.'));
    docs.forEach(function(d) {
        msg.appendChild(document.createElement('br'));
        msg.appendChild(document.createTextNode('· ' + d.name));
    });
    msg.appendChild(document.createElement('br'));
    msg.appendChild(document.createTextNode('궁금하신 내용을 입력해 주세요.'));
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    const input = document.getElementById('messageInput');
    if (input) input.focus();
}

// 선택한 문서 패널(.checking-list) : 체크박스 선택 상태와 동기화
function initCheckingList() {
    document.querySelectorAll('.checking-list').forEach(function(panel) {
        const box = panel.closest('.flow-box');
        if (!box || panel.dataset.bound) return;
        panel.dataset.bound = '1';

        const chips = panel.querySelector('.checking-chips');
        const countEl = panel.querySelector('.checking-count em');
        const getChecks = function() { return box.querySelectorAll('.list-btn input[type="checkbox"]:not(:disabled)'); };
        const chkAll = box.querySelector('#chkAll');

        function nameOf(chk) {
            const label = box.querySelector('label[for="' + chk.id + '"]');
            const fn = label && label.querySelector('.file-name');
            const flag = label && label.querySelector('[class*="flag"]');
            const txt = fn ? fn.textContent : (label ? label.textContent : chk.id);
            const name = txt.replace(/\s+/g, ' ').trim();
            // 판매중 / 판매중지 같은 상태는 [판매중] 형태로 앞에 붙임
            const status = flag ? flag.textContent.replace(/\s+/g, ' ').trim() : '';
            return status ? '[' + status + '] ' + name : name;
        }

        function render() {
            const checked = Array.from(getChecks()).filter(function(c) { return c.checked; });
            chips.innerHTML = '';
            checked.forEach(function(chk) {
                const name = nameOf(chk);
                const li = document.createElement('li');
                const span = document.createElement('span');
                span.className = 'chip-name';
                span.textContent = name;
                span.title = name;
                const x = document.createElement('button');
                x.type = 'button';
                x.className = 'chip-x';
                x.setAttribute('aria-label', name + ' 선택 해제');
                x.dataset.target = chk.id;
                li.appendChild(span);
                li.appendChild(x);
                chips.appendChild(li);
            });
            countEl.textContent = checked.length;
            panel.hidden = checked.length === 0;
            const total = box.querySelector('.tblInfo .info .val');
            if (total) total.textContent = getChecks().length;
            if (chkAll) {
                chkAll.disabled = getChecks().length === 0;
                chkAll.checked = checked.length > 0 && checked.length === getChecks().length;
            }
        }

        // 개별 체크 / 전체선택 변경
        box.addEventListener('change', function(e) {
            if (e.target === chkAll) {
                getChecks().forEach(function(c) { c.checked = chkAll.checked; });
            }
            if (e.target === chkAll || (e.target.matches && e.target.matches('.list-btn input[type="checkbox"]:not(:disabled)'))) render();
        });

        // 칩의 X / 선택 초기화
        panel.addEventListener('click', function(e) {
            const x = e.target.closest('.chip-x');
            if (x) {
                const chk = document.getElementById(x.dataset.target);
                if (chk) chk.checked = false;
                render();
                return;
            }
            if (e.target.closest('.checking-done')) {
                const docs = Array.from(getChecks()).filter(function(c) { return c.checked; })
                    .map(function(c) { return { id: c.id, name: nameOf(c) }; });
                if (!docs.length) return;
                showFlowLoading(function() { enterChatWithDocs(docs); }, 300);
                return;
            }
            if (e.target.closest('.checking-reset')) {
                getChecks().forEach(function(c) { c.checked = false; });
                render();
            }
        });

        panel.render = render;   // 목록을 다시 그린 뒤 panel.render() 호출 가능
        render();
    });
}

// 메인 초기화 함수
window.initChat = function() {
    let currentMenuId = null;
    let currentStep = 1;

    const btnBack = document.getElementById('btnBack');
    const flow01 = document.getElementById('flow01');
    const chatFlow = document.getElementById('chatFlow');
    const chatLive = document.getElementById('chatLive');
    const btnToggleFlow = document.getElementById('btnToggleFlow');

    if (!flow01) return;

    window.initAccordion();//아코디언 리스트 조회 후 호출 필요
    window.initCopyPolicyNo();//복사버튼
    window.initSelSearch(); //검색 조건

    initHomeButtons();
    initCheckingList();//문서체크

    // 접기/펼치기 토글 (초기 상태: 열림)
    if (btnToggleFlow && chatLive) {
        setChatOpen(true);
        btnToggleFlow.onclick = function() {
            setChatOpen(chatLive.classList.contains('collapsed'));
        };
    }

    // Step 제어 함수
    function renderStep(menuId, step) {
        // 모든 flow-box 숨김
        const allBoxes = document.querySelectorAll('.flow-box');
        allBoxes.forEach(box => box.style.display = 'none');

        if (step === 1 || !menuId) {
            if (flow01) flow01.style.display = 'block'; // 메인 화면 확실하게 display: block 처리
            if (btnBack) btnBack.style.display = 'none';
            currentMenuId = null;
            currentStep = 1;
        } else {
            const target = document.querySelector(`.menu-box[data-menu="${menuId}"][data-step="${step}"]`);
            if (target) {
                target.style.display = 'block';
                if (btnBack) btnBack.style.display = 'block';
                currentMenuId = menuId;
                currentStep = step;

                // [REQ-CH-012] 사용인 확인 라디오 토글 초기화
                if (menuId === 'REQ-CH-012' && step === 3) {
                    toggleSearchArea();
                }
            } else {
                // 매칭되는 step이 없으면 안전하게 메인 화면으로 복귀
                if (flow01) flow01.style.display = 'block';
                if (btnBack) btnBack.style.display = 'none';
            }
        }
    }

    // 초기 화면 실행
    renderStep(null, 1);

    // 처음으로 버튼
    if (btnBack) {
        btnBack.onclick = function() {
            endProductQna();//Q&A종료          
            showFlowLoading(() => {
                renderStep(null, 1);
            }, 300);
        };
    }

    // [공통] 검색 및 버튼 유효성 검증 함수
    function executeSearch($el) {
        const $currentBox = $el.closest('.flow-box');
        const menuId = $currentBox.data('menu');
        const step = Number($currentBox.data('step'));

        // [REQ-CH-012] 3단계: 사용인 확인 검색 입력 필드 검증
        if (menuId === 'REQ-CH-012' && step === 3) {
            const $visibleSearchItem = $currentBox.find('.search-item:visible');
            let emptyInput = null;
            let alertMsg = '검색어를 입력해 주세요.';

            $visibleSearchItem.find('input.ipt').each(function(index) {
                const $ipt = $(this);
                if (!$ipt.val().trim()) {
                    emptyInput = $ipt;
                    if (index === 0) {
                        alertMsg = '이름을 입력해 주세요.';
                    } else if (index === 1) {
                        const placeholder = $ipt.attr('placeholder') || '';
                        alertMsg = `${placeholder}를(을) 입력해 주세요.`;
                    }
                    return false;
                }
            });

            if (emptyInput) {
                uiInfo.pt.alert('', alertMsg, function() {
                    emptyInput.focus();
                });
                return false;
            }
            return true;
        }

        // 검색 조건(select) + 입력창 검증
        const $chg = $el.closest('.chage-inp');
        if ($chg.length) {
            const idx = Math.max($chg.find('select')[0].selectedIndex, 0);
            const $ipt = $chg.children('.iptWrap').eq(idx).find('input.ipt');
            if (!$ipt.val() || !$ipt.val().trim()) {
                const msgs = ['증권번호를 입력해 주세요.', '계약자명을 입력해 주세요.', '판매인 이름을 입력해 주세요.'];
                uiInfo.pt.alert('', msgs[idx] || '검색어를 입력해 주세요.', function() { $ipt.focus(); });
                return false;
            }
            return true;
        }

        let isValid = true;
        let targetIpt = null;

        // 일반 검색창 입력 필드 검증
        $currentBox.find('input.ipt.search').each(function() {
            const $iptField = $(this);
            if ($iptField.is(':visible') && !$iptField.val().trim()) {
                isValid = false;
                targetIpt = $iptField;
                return false;
            }
        });

        if (!isValid && targetIpt) {
            let msg = '검색어를 입력해 주세요.';
            if (['REQ-CH-002', 'REQ-CH-003', 'REQ-CH-004', 'REQ-CH-005', 'REQ-CH-024'].includes(menuId)) {
                msg = '증권번호를 입력해 주세요.';
            } else if (['REQ-CH-021', 'REQ-CH-022', 'REQ-CH-023', 'REQ-CH-025', 'REQ-CH-026'].includes(menuId)) {
                msg = '고객명을 입력해 주세요.';
            } else if (menuId === 'REQ-CH-031') {
                msg = '지점명을 입력해 주세요.';
            } else if (menuId === 'REQ-CH-013') {
                msg = '상품명을 입력해 주세요.';
            }

            uiInfo.pt.alert('', msg, function() {
                targetIpt.focus();
            });
            return false;
        }

        return true;
    }

    // 메뉴 버튼 및 서브 메뉴 버튼 통합 클릭 처리
    if (chatFlow) {
        chatFlow.onclick = function(e) {
            const btn = e.target.closest('button') || e.target.closest('a');
            if (!btn) return;

            // 1. 검색 버튼 또는 .search-item 내부 버튼 클릭 시 유효성 검증 (단, btn-prev 클래스가 있는 검색 버튼은 제외)
            if ((btn.classList.contains('icoBtn_search') && !btn.classList.contains('btn-prev')) || $(btn).closest('.search-item').length > 0) {
                if (!executeSearch($(btn))) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
                return;
            }

            // 1-1. 처음으로 버튼 클릭
            if (btn.classList.contains('btn-home')) {
                endProductQna();//Q&A종료          
                showFlowLoading(() => {
                    renderStep(null, 1);
                }, 300);
                return;
            }
            // 1-2. 첫 단계(data-step="2")로 이동: 현재 진행 중인 플로우 기준
            if (btn.classList.contains('prev-first')) {
                showFlowLoading(() => {
                    renderStep(currentMenuId, 2);
                }, 300);
                return;
            }
            // 2. 이전 버튼 클릭
            if (btn.classList.contains('btn-prev')) {
                endProductQna();//Q&A종료   
                showFlowLoading(() => {
                    if (currentStep > 1) {
                        renderStep(currentMenuId, currentStep - 1);
                    } else {
                        renderStep(null, 1);
                    }
                }, 300);

                return;
            }

            // 3. 다음/확인/신청 버튼 클릭 처리 (컨텐츠별 유효성 검사)
            if (btn.classList.contains('btn-next')) {
                const $currentBox = $(btn).closest('.flow-box');
                const menuId = currentMenuId || $currentBox.data('menu');
                const step = currentStep || Number($currentBox.data('step'));

                // [REQ-CH-003 반송 / REQ-CH-004 청약철회] 2단계: 계약 선택 라디오 체크 및 심사자 체크
                if ((menuId === 'REQ-CH-003' || menuId === 'REQ-CH-004') && step === 2) {
                    const radioName = menuId === 'REQ-CH-003' ? 'selectItem3' : 'selectItem4';
                    const selectedItem = document.querySelector(`input[name="${radioName}"]:checked`);
                    
                    if (!selectedItem) {
                        uiInfo.pt.alert('', '신청할 계약을 선택해주세요.');
                        return;
                    }

                    // 반송(REQ-CH-003) 전용: 심사자 배정 여부 확인
                    if (menuId === 'REQ-CH-003') {
                        const reviewer = selectedItem
                            ?.closest('.list-btn')
                            ?.querySelector('.tit:last-of-type span:last-child')
                            ?.textContent.trim();

                        if (reviewer == null || reviewer === '' || reviewer === '-') {
                            uiInfo.pt.alert('', '심사중인 계약은 반송 신청이 불가합니다. 심사자가 배정되어야 합니다.');
                            return;
                        }
                    }
                }

                // [REQ-CH-003 반송 / REQ-CH-004 청약철회] 3단계: 전달 내용 입력 체크
                if ((menuId === 'REQ-CH-003' || menuId === 'REQ-CH-004') && step === 3) {
                    const $textarea = $currentBox.find('textarea.ipt');
                    if ($textarea.length && !$textarea.val().trim()) {
                        uiInfo.pt.alert('', '전달 내용을 입력해 주세요.', function() {
                            $textarea.focus();
                        });
                        return;
                    }
                }

                // [REQ-CH-005 가입설계서 재발송] 2단계: 대상 계약 선택 체크
                if (menuId === 'REQ-CH-005' && step === 2) {
                    if (!$('input[name="selectItem005"]:checked').length) {
                        uiInfo.pt.alert('', '가입설계서 재발송 대상을 선택해 주세요.');
                        return;
                    }
                }

                // [REQ-CH-005 가입설계서 재발송] 3단계: 라디오 선택 체크 추가
                if (menuId === 'REQ-CH-005' && step === 3) {
                    if (!$currentBox.find('input[type="radio"]:checked').length) {
                        uiInfo.pt.alert('', '가입설계서 재발송 대상자를 선택해 주세요.');
                        return;
                    }
                }
                // [REQ-CH-012] 2단계: 검색조건 선택 체크
                if (menuId === 'REQ-CH-012' && step === 2) {
                    if (!$currentBox.find('input[type="radio"]:checked').length) {
                        uiInfo.pt.alert('', '사용인 검색 조건을 선택해 주세요.');
                        return;
                    }
                }

                // [REQ-CH-031] 활동 입력 3단계 밸리데이션 추가
                if (menuId === 'REQ-CH-031' && step === 4) {
                    // 1. 활동 구분 라디오 선택 체크
                    if (!$currentBox.find('input[name="gaActDv"]:checked').length) {
                        uiInfo.pt.alert('', '활동 구분을 선택해 주세요.');
                        return;
                    }
                    // 2. 지점 검색 입력값 체크
                    const $branchIpt = $currentBox.find('input.ipt.search');
                    if ($branchIpt.length && !$branchIpt.val().trim()) {
                        uiInfo.pt.alert('', '지점을 검색하거나 입력해 주세요.', function() {
                            $branchIpt.focus();
                        });
                        return;
                    }
                    // 3. 약속 일자 체크
                    const $actDt = $currentBox.find('#gaActDt');
                    if ($actDt.length && !$actDt.val().trim()) {
                        uiInfo.pt.alert('', '약속 일자를 입력해 주세요.', function() {
                            $actDt.focus();
                        });
                        return;
                    }
                    // 4. 약속 장소 체크
                    const $actPl = $currentBox.find('#gaActPl');
                    if ($actPl.length && !$actPl.val().trim()) {
                        uiInfo.pt.alert('', '약속 장소를 입력해 주세요.', function() {
                            $actPl.focus();
                        });
                        return;
                    }
                    // 5. 약속 시간(시/분) 체크
                    const $actHH = $currentBox.find('#gaActHH');
                    const $actMM = $currentBox.find('#gaActMM');
                    if ($actHH.length && $actHH.val().includes('00시')) {
                        uiInfo.pt.alert('', '약속 시간을 선택해 주세요.', function() {
                            $actHH.focus();
                        });
                        return;
                    }
                    if ($actMM.length && $actMM.val().includes('00분')) {
                        uiInfo.pt.alert('', '약속 분을 선택해 주세요.', function() {
                            $actMM.focus();
                        });
                        return;
                    }
                    // 6. 출장 일정 체크 (필요한 경우)
                    const $actBtDt = $currentBox.find('#actBtDt');
                    const $actBtEdDt = $currentBox.find('#actBtEdDt');
                    if ($actBtDt.length && !$actBtDt.val().trim()) {
                        uiInfo.pt.alert('', '출장 시작일을 입력해 주세요.', function() {
                            $actBtDt.focus();
                        });
                        return;
                    }
                    if ($actBtEdDt.length && !$actBtEdDt.val().trim()) {
                        uiInfo.pt.alert('', '출장 종료일을 입력해 주세요.', function() {
                            $actBtEdDt.focus();
                        });
                        return;
                    }
                    // 7. 메모 내용 체크
                    const $textarea = $currentBox.find('textarea.ipt');
                    if ($textarea.length && !$textarea.val().trim()) {
                        uiInfo.pt.alert('', '메모 내용을 입력해 주세요.', function() {
                            $textarea.focus();
                        });
                        return;
                    }
                }

                // 검증 통과 시 다음 Step 진행 (또는 완료 처리)
                showFlowLoading(() => {
                    renderStep(currentMenuId, currentStep + 1);
                }, 400);

                return;
            }

            // 4. Flow 메인 및 메뉴 depth 버튼 클릭 처리
            if (btn.id) {
                const menuId = btn.id;

                const targetStep2 = document.querySelector(`.menu-box[data-menu="${menuId}"][data-step="2"]`);
                const targetStep3 = document.querySelector(`.menu-box[data-menu="${menuId}"][data-step="3"]`);
                const targetStep4 = document.querySelector(`.menu-box[data-menu="${menuId}"][data-step="4"]`);

                if (targetStep2) {
                    showFlowLoading(() => {
                        renderStep(menuId, 2);
                    }, 400);
                } else if (targetStep3) {
                    showFlowLoading(() => {
                        renderStep(menuId, 3);
                    }, 400);
                } else if (targetStep4) {
                    showFlowLoading(() => {
                        renderStep(menuId, 4);
                    }, 400);
                }
            }
        };
        
        // 엔터 키 검색 이벤트 처리
        chatFlow.onkeypress = function(e) {
            if (e.key === 'Enter' && e.target.classList.contains('ipt') && e.target.classList.contains('search')) {
                if (!executeSearch($(e.target))) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            }
        };
    }

    // [REQ-CH-012] 라디오 전환 전용 함수
    function toggleSearchArea() {
        const iptFilt3_1 = document.getElementById('iptFilt3_1');
        const search1 = document.getElementById('search1');
        const search2 = document.getElementById('search2');

        if (!search1 || !search2) return;

        if (iptFilt3_1 && iptFilt3_1.checked) {
            search1.style.display = 'flex';
            search2.style.display = 'none';
        } else {
            search1.style.display = 'none';
            search2.style.display = 'flex';
        }
    }

    const iptFilt3_1 = document.getElementById('iptFilt3_1');
    const iptFilt3_2 = document.getElementById('iptFilt3_2');
    if (iptFilt3_1) iptFilt3_1.addEventListener('change', toggleSearchArea);
    if (iptFilt3_2) iptFilt3_2.addEventListener('change', toggleSearchArea);
    /*
    function fit(p) {
        p.classList.remove('is-stacked');
        if (p.clientWidth && p.scrollWidth > p.clientWidth) p.classList.add('is-stacked');
    }
    function observeAll() {
        document.querySelectorAll('.chat-content .pagination:not([data-fit])').forEach(function (p) {
            p.setAttribute('data-fit', '1');
            new ResizeObserver(function () { fit(p); }).observe(p);
            fit(p);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeAll);
    else observeAll();
    window.initPagingFit = observeAll;   // 페이징을 동적으로 그린 뒤에 호출
    */

    // 상품 Q&A 종료 처리: 선택 문서 초기화 + 채팅에 종료 안내
    function endProductQna() {
        if (currentMenuId !== 'REQ-CH-013') return;      // 013 한정

        window.selectedDocs = [];

        document.querySelectorAll('.menu-box[data-menu="REQ-CH-013"]').forEach(function(box) {
            box.querySelectorAll('.list-btn input[type="checkbox"]').forEach(function(c) { c.checked = false; });
            const panel = box.querySelector('.checking-list');
            if (panel && panel.render) panel.render();
        });

        setChatOpen(true); // 안내가 바로 보이도록 채팅 열기
        appendMessage(
            '**상품 Q&A가 종료되었습니다.**\n' +
            '지금부터는 **일반대화가 진행**됩니다.\n' +
            '새로운 상품 Q&A를 하시려면 **상품 Q&A버튼을 누르시고 다시 진행**해 주세요.',
            'received'
        );
        const last = document.getElementById('chatMessages').lastElementChild;
        if (last) last.classList.add('qna-end-notice');
    }
    
    const branch = document.getElementById('btnBranch');
    const support = document.getElementById('btnSupport');


    // 모바일 기기 판별
    function isMobileDevice() {
        const ua = /Android|iPhone|iPad|iPod|Mobile|SamsungBrowser/i.test(navigator.userAgent);
        // iPadOS는 UA가 Mac으로 나오므로 터치 + 좁은 화면으로도 판별
        const touchNarrow = window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024;
        return ua || touchNarrow;
    }

    // 팝업 오픈 공통 함수
    function openChatPopup(popupUrl) {
        // 모바일: 팝업 크기 지정이 무시되므로 전체 화면(새 탭)으로 열기
        if (isMobileDevice()) {
            const win = window.open(popupUrl, '_blank');
            // 팝업 차단 등으로 열리지 않으면 현재 창에서 이동
            if (!win) window.location.href = popupUrl;
            return;
        }

        // PC: 가용 너비가 1200px 이하면 전체 너비, 초과면 80%(최대 1200px), 중앙 정렬
        const availW = window.screen.availWidth;
        const availH = window.screen.availHeight;
        const width  = availW <= 1200
            ? availW
            : Math.min(Math.floor(availW * 0.8), 1200);
        const height = Math.floor(availH * 0.8);
        const left   = Math.floor((availW - width) / 2);
        const top    = Math.floor((availH - height) / 2);

        const popupFeatures = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
        const win = window.open(popupUrl, '_blank', popupFeatures);
        if (win) win.focus();
    }

    // 지점조회 클릭 시
    if (branch) {
        branch.addEventListener('click', function () {
            openChatPopup('../comm/branch.html');
        });
    }

    // 통합시스템 클릭 시
    if (support) {
        support.addEventListener('click', function () {
            openChatPopup('../comm/support.html');
        });
    }
};

document.addEventListener('click', (e) => {
    if (!e.target.closest('.win-close')) return;
    window.close();
    // 닫히지 않았다면 이전 페이지로, 이전 기록이 없으면 홈으로
    setTimeout(() => {
        if (!window.closed) {
            history.length > 1 ? history.back() : (location.href = '/');
        }
    }, 100);
});


// 최초 자동 실행
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initChat);
} else {
    window.initChat();
}

// 메시지 전송 로직
window.handleKeyPress = function(event) {
    if (event.key === 'Enter') sendMessage();
};

window.sendMessage = function() {
    const messageInput = document.getElementById('messageInput');
    if (!messageInput) return;

    const text = messageInput.value.trim();
    if (!text) return;

    appendMessage(text, 'sent');
    messageInput.value = '';

    showChatLoading();

    setTimeout(() => {
        hideChatLoading();
        receiveMessage('전송하신 "' + text + '"에 대한 서버 응답입니다.');
    }, 1000);
};

window.receiveMessage = function(text) {
    appendMessage(text, 'received');
};

// window.appendMessage = function(text, type) {
//     const chatMessages = document.getElementById('chatMessages');
//     if (!chatMessages) return;

//     const messageDiv = document.createElement('div');
//     messageDiv.classList.add('message', type);
//     messageDiv.textContent = text;
    
//     chatMessages.appendChild(messageDiv);
//     chatMessages.scrollTop = chatMessages.scrollHeight;
// };
// 마크다운 렌더링 (HTML에 들여쓰기된 텍스트도 처리)
window.renderMarkdown = function(el) {
    if (!el || !window.marked || !window.DOMPurify) return;
    const raw = el.textContent.replace(/\r/g, '');
    const lines = raw.split('\n');
    // 공통 들여쓰기 제거 (4칸 이상이면 마크다운이 코드 블록으로 인식하므로 필수)
    const indents = lines.filter(function(l) { return l.trim(); })
        .map(function(l) { return l.match(/^\s*/)[0].length; });
    const min = indents.length ? Math.min.apply(null, indents) : 0;
    const text = lines.map(function(l) { return l.slice(min); }).join('\n').trim();

    const opts = { breaks: true };
    const html = marked.parse ? marked.parse(text, opts) : marked(text, opts);
    el.classList.add('markdown-body');
    el.innerHTML = DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
    el.querySelectorAll('a').forEach(function(a) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
    });
};

window.appendMessage = function(text, type) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;

    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', type);
    messageDiv.textContent = text;                 // 우선 텍스트로 넣고
    if (type === 'received') window.renderMarkdown(messageDiv);   // 답변만 마크다운 변환

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

// 페이지에 미리 들어 있는 답변 말풍선도 변환 (실제 연동 시 이 부분은 필요 없음)
function initStaticMarkdown() {
    document.querySelectorAll('#chatMessages .message.received:not(.docs-notice):not(.markdown-body)')
        .forEach(window.renderMarkdown);
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStaticMarkdown);
} else {
    initStaticMarkdown();
}