/* ============================================================
   PPT MD Studio - Main App
   ============================================================ */

const App = (() => {
  // ===== 상태 =====
  const state = {
    styles: [],
    mdTemplates: [],
    categories: { platform: [], category: [], use_case: [] },
    currentStyleId: null,
    currentMDTab: { platform: 'claude_for_ppt', category: 'cover' },
    filter: { platform: 'all', usecase: 'all', search: '' },
    isEditingMD: false
  };

  // ===== 초기 로딩 =====
  async function init() {
    bindGlobalEvents();
    updateConnectionStatus();
    
    try {
      showLoading();
      const data = await API.getAll();
      state.styles = data.styles || [];
      state.mdTemplates = data.md_templates || [];
      state.categories = data.categories || { platform: [], category: [], use_case: [] };
      
      renderFilterBar();
      renderGallery();
    } catch (err) {
      showError('데이터를 불러올 수 없습니다: ' + err.message);
    }
  }

  function showLoading() {
    document.getElementById('main-content').innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <div>데이터 불러오는 중...</div>
      </div>
    `;
  }

  function showError(msg) {
    document.getElementById('main-content').innerHTML = `
      <div class="empty-state">
        <div class="icon"><i class="ti ti-alert-circle"></i></div>
        <div>${UI.escapeHtml(msg)}</div>
      </div>
    `;
  }

  // ===== 연결 상태 표시 =====
  function updateConnectionStatus() {
    const status = API.getStatus();
    const el = document.getElementById('connection-status');
    if (!el) return;
    
    const labelMap = {
      demo: { dot: 'demo', text: '데모 모드 (LocalStorage)' },
      connected: { dot: 'online', text: 'Sheets 연결됨' }
    };
    const cfg = labelMap[status.mode];
    el.innerHTML = `<span class="connection-dot ${cfg.dot}"></span><span>${cfg.text}</span>`;
  }

  // ===== 필터 바 렌더링 =====
  function renderFilterBar() {
    const filterBar = document.getElementById('filter-bar');
    if (!filterBar) return;
    
    const platforms = state.categories.platform || [];
    const useCases = state.categories.use_case || [];
    
    filterBar.innerHTML = `
      <div class="search-box">
        <i class="ti ti-search icon"></i>
        <input type="text" id="search-input" placeholder="스타일명/태그 검색..." />
      </div>
      
      <span class="filter-divider"></span>
      
      <span class="filter-label">플랫폼:</span>
      <button class="filter-btn ${state.filter.platform === 'all' ? 'active' : ''}" data-filter-type="platform" data-filter-value="all">전체</button>
      ${platforms.map(p => `
        <button class="filter-btn ${state.filter.platform === p.value ? 'active' : ''}" data-filter-type="platform" data-filter-value="${p.value}">${UI.escapeHtml(p.label_ko)}</button>
      `).join('')}
      
      <span class="filter-divider"></span>
      
      <span class="filter-label">용도:</span>
      <button class="filter-btn ${state.filter.usecase === 'all' ? 'active' : ''}" data-filter-type="usecase" data-filter-value="all">전체</button>
      ${useCases.map(u => `
        <button class="filter-btn ${state.filter.usecase === u.value ? 'active' : ''}" data-filter-type="usecase" data-filter-value="${u.value}">${UI.escapeHtml(u.label_ko)}</button>
      `).join('')}
    `;
    
    // 필터 버튼 이벤트
    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.filterType;
        const value = btn.dataset.filterValue;
        state.filter[type] = value;
        renderFilterBar();
        renderGallery();
      });
    });
    
    // 검색 이벤트 (debounce)
    const searchInput = filterBar.querySelector('#search-input');
    searchInput.value = state.filter.search;
    searchInput.addEventListener('input', UI.debounce((e) => {
      state.filter.search = e.target.value.toLowerCase();
      renderGallery();
    }, 200));
  }

  // ===== 갤러리 렌더링 =====
  function renderGallery() {
    const filtered = state.styles.filter(s => {
      // 플랫폼 필터: 해당 플랫폼 MD가 하나라도 있어야 통과
      if (state.filter.platform !== 'all') {
        const has = state.mdTemplates.some(m => 
          m.style_id === s.style_id && m.platform === state.filter.platform
        );
        if (!has) return false;
      }
      
      // 용도 필터
      if (state.filter.usecase !== 'all') {
        const useCases = Array.isArray(s.use_cases) ? s.use_cases : 
                         String(s.use_cases || '').split(',').map(x => x.trim());
        if (!useCases.includes(state.filter.usecase)) return false;
      }
      
      // 검색
      if (state.filter.search) {
        const haystack = [
          s.style_name,
          s.style_id,
          ...(Array.isArray(s.tags) ? s.tags : String(s.tags || '').split(','))
        ].join(' ').toLowerCase();
        if (!haystack.includes(state.filter.search)) return false;
      }
      
      return true;
    });

    const main = document.getElementById('main-content');
    
    if (filtered.length === 0) {
      main.innerHTML = `
        <div class="style-grid">
          <div class="empty-state">
            <div class="icon"><i class="ti ti-folder-open"></i></div>
            <div>조건에 맞는 스타일이 없습니다.</div>
          </div>
        </div>
      `;
      return;
    }
    
    const cardsHtml = filtered.map(s => {
      const tags = Array.isArray(s.tags) ? s.tags : String(s.tags || '').split(',').map(x => x.trim()).filter(Boolean);
      return `
        <div class="style-card" data-id="${UI.escapeHtml(s.style_id)}">
          <div class="style-preview" style="background: ${UI.escapeHtml(s.bg_color)};">
            <div style="position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: ${UI.escapeHtml(s.primary_color)};"></div>
            <div class="style-preview-text">
              <div class="style-preview-title" style="color: ${UI.escapeHtml(s.text_color)};">제목 영역</div>
              <div class="style-preview-body" style="color: ${UI.escapeHtml(s.text_color)};">본문 텍스트가 여기에 표시됩니다</div>
            </div>
          </div>
          <div class="style-card-name">${UI.escapeHtml(s.style_name)}</div>
          <div class="color-chips">
            <div class="color-chip" style="background: ${UI.escapeHtml(s.primary_color)};" title="${UI.escapeHtml(s.primary_color)}"></div>
            <div class="color-chip" style="background: ${UI.escapeHtml(s.secondary_color)};" title="${UI.escapeHtml(s.secondary_color)}"></div>
            <div class="color-chip" style="background: ${UI.escapeHtml(s.bg_color)};" title="${UI.escapeHtml(s.bg_color)}"></div>
          </div>
          <div class="tags">
            ${tags.slice(0, 3).map(t => `<span class="tag">${UI.escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');
    
    main.innerHTML = `<div class="style-grid">${cardsHtml}</div>`;
    
    main.querySelectorAll('.style-card').forEach(card => {
      card.addEventListener('click', () => showDetail(card.dataset.id));
    });
  }

  // ===== 상세 화면 =====
  async function showDetail(styleId) {
    state.currentStyleId = styleId;
    state.isEditingMD = false;
    
    const main = document.getElementById('main-content');
    main.innerHTML = `<div class="loading"><div class="spinner"></div><div>로딩 중...</div></div>`;
    
    // 필터바 숨김
    const fb = document.getElementById('filter-bar');
    if (fb) fb.classList.add('hidden');
    
    try {
      const detail = await API.getStyleDetail(styleId);
      renderDetail(detail);
    } catch (err) {
      showError('상세 정보를 불러올 수 없습니다: ' + err.message);
    }
  }

  function renderDetail(style) {
    const platforms = Object.keys(style.md_templates || {});
    if (!platforms.length) {
      document.getElementById('main-content').innerHTML = `
        <button class="back-btn" id="back-btn"><i class="ti ti-arrow-left"></i> 갤러리로</button>
        <div class="empty-state">
          <div class="icon"><i class="ti ti-file-off"></i></div>
          <div>등록된 MD 템플릿이 없습니다.</div>
          <button class="btn btn-primary" style="margin-top: 16px;" id="add-md-empty">
            <i class="ti ti-plus"></i> MD 템플릿 추가
          </button>
        </div>
      `;
      document.getElementById('back-btn').addEventListener('click', backToGallery);
      const addBtn = document.getElementById('add-md-empty');
      if (addBtn) addBtn.addEventListener('click', () => showAddMDForm(style.style_id));
      return;
    }
    
    if (!platforms.includes(state.currentMDTab.platform)) {
      state.currentMDTab.platform = platforms[0];
    }
    const categories = Object.keys(style.md_templates[state.currentMDTab.platform] || {});
    if (!categories.includes(state.currentMDTab.category)) {
      state.currentMDTab.category = categories[0];
    }
    
    const platformLabels = Object.fromEntries((state.categories.platform || []).map(p => [p.value, p.label_ko]));
    const categoryLabels = Object.fromEntries((state.categories.category || []).map(c => [c.value, c.label_ko]));
    
    const tags = Array.isArray(style.tags) ? style.tags : String(style.tags || '').split(',').map(x => x.trim()).filter(Boolean);
    const useCases = Array.isArray(style.use_cases) ? style.use_cases : String(style.use_cases || '').split(',').map(x => x.trim()).filter(Boolean);
    const useCaseLabels = useCases.map(uc => {
      const found = (state.categories.use_case || []).find(u => u.value === uc);
      return found ? found.label_ko : uc;
    });
    
    document.getElementById('main-content').innerHTML = `
      <button class="back-btn" id="back-btn"><i class="ti ti-arrow-left"></i> 갤러리로</button>
      
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
        <div>
          <h1 style="margin-bottom: 4px;">${UI.escapeHtml(style.style_name)}</h1>
          <div style="font-size: 12px; color: var(--color-text-tertiary); font-family: var(--font-mono);">${UI.escapeHtml(style.style_id)}</div>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-sm" id="edit-style-btn"><i class="ti ti-edit"></i> 스타일 편집</button>
          <button class="btn btn-sm" id="add-md-btn"><i class="ti ti-plus"></i> MD 추가</button>
          <button class="btn btn-sm" id="delete-style-btn" style="color: var(--color-text-danger);">
            <i class="ti ti-trash"></i> 삭제
          </button>
        </div>
      </div>
      
      <div class="detail-layout">
        <!-- 좌측: 스타일 정보 -->
        <aside class="detail-sidebar">
          <div class="detail-section">
            <div class="detail-section-label">색상 팔레트</div>
            ${[
              ['Primary', style.primary_color],
              ['Secondary', style.secondary_color],
              ['Background', style.bg_color],
              ['Text', style.text_color]
            ].map(([label, color]) => `
              <div class="color-info-row">
                <div class="color-chip lg" style="background: ${UI.escapeHtml(color)};"></div>
                <code>${UI.escapeHtml(color)}</code>
                <span class="color-info-label">${label}</span>
              </div>
            `).join('')}
          </div>
          
          <div class="detail-section">
            <div class="detail-section-label">폰트</div>
            <div class="font-info-row"><span class="font-info-label">제목</span><span>${UI.escapeHtml(style.heading_font)}</span></div>
            <div class="font-info-row"><span class="font-info-label">본문</span><span>${UI.escapeHtml(style.body_font)}</span></div>
          </div>
          
          <div class="detail-section">
            <div class="detail-section-label">마스터 레이아웃</div>
            <div style="font-size: 13px; color: var(--color-text-primary);">${UI.escapeHtml(style.master_desc || '-')}</div>
          </div>
          
          ${useCaseLabels.length ? `
            <div class="detail-section">
              <div class="detail-section-label">용도</div>
              <div class="tags">${useCaseLabels.map(u => `<span class="tag">${UI.escapeHtml(u)}</span>`).join('')}</div>
            </div>
          ` : ''}
          
          ${tags.length ? `
            <div class="detail-section">
              <div class="detail-section-label">태그</div>
              <div class="tags">${tags.map(t => `<span class="tag">${UI.escapeHtml(t)}</span>`).join('')}</div>
            </div>
          ` : ''}
          
          <div class="detail-section">
            <div class="detail-section-label">메타</div>
            <div style="font-size: 11px; color: var(--color-text-tertiary);">
              생성: ${UI.escapeHtml(UI.formatDate(style.created_at))}<br/>
              수정: ${UI.escapeHtml(UI.formatDate(style.updated_at))}<br/>
              MD: ${style.md_count || 0}개
            </div>
          </div>
        </aside>
        
        <!-- 우측: MD 영역 -->
        <div class="md-content">
          <div class="md-platform-tabs">
            ${platforms.map(p => `
              <button class="filter-btn ${p === state.currentMDTab.platform ? 'active' : ''}" 
                      data-platform="${p}" style="font-size: 12px; padding: 7px 14px;">
                ${UI.escapeHtml(platformLabels[p] || p)}
              </button>
            `).join('')}
          </div>
          
          <div class="md-category-tabs" id="category-tabs">
            ${categories.map(c => `
              <button class="md-tab ${c === state.currentMDTab.category ? 'active' : ''}" data-category="${c}">
                ${UI.escapeHtml(categoryLabels[c] || c)}
              </button>
            `).join('')}
          </div>
          
          <div class="md-code-container">
            <div class="md-code-actions">
              <span class="meta">
                ${UI.escapeHtml(platformLabels[state.currentMDTab.platform] || state.currentMDTab.platform)} / 
                ${UI.escapeHtml(categoryLabels[state.currentMDTab.category] || state.currentMDTab.category)}
                ${(() => {
                  const md = style.md_templates[state.currentMDTab.platform][state.currentMDTab.category];
                  return md.version ? ` · v${UI.escapeHtml(md.version)}` : '';
                })()}
              </span>
              <button class="action-btn" id="claude-improve-btn" title="Claude로 개선">
                <i class="ti ti-wand"></i> 개선
              </button>
              <button class="action-btn" id="edit-md-btn">
                <i class="ti ti-edit"></i> 편집
              </button>
              <button class="action-btn" id="copy-md-btn">
                <i class="ti ti-copy"></i> 복사
              </button>
            </div>
            <div class="md-code-content" id="md-content">${UI.escapeHtml(style.md_templates[state.currentMDTab.platform][state.currentMDTab.category].md_content)}</div>
          </div>
        </div>
      </div>
    `;
    
    bindDetailEvents(style);
  }

  function bindDetailEvents(style) {
    document.getElementById('back-btn').addEventListener('click', backToGallery);
    
    document.getElementById('edit-style-btn').addEventListener('click', () => showEditStyleForm(style));
    document.getElementById('add-md-btn').addEventListener('click', () => showAddMDForm(style.style_id));
    document.getElementById('delete-style-btn').addEventListener('click', () => deleteStyle(style.style_id));
    
    document.querySelectorAll('.md-platform-tabs .filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currentMDTab.platform = btn.dataset.platform;
        const newCats = Object.keys(style.md_templates[state.currentMDTab.platform] || {});
        if (!newCats.includes(state.currentMDTab.category)) state.currentMDTab.category = newCats[0];
        renderDetail(style);
      });
    });
    
    document.querySelectorAll('.md-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currentMDTab.category = btn.dataset.category;
        renderDetail(style);
      });
    });
    
    document.getElementById('copy-md-btn').addEventListener('click', (e) => {
      const md = style.md_templates[state.currentMDTab.platform][state.currentMDTab.category];
      const content = document.getElementById('md-content').textContent;
      UI.copyToClipboard(content).then(() => {
        const btn = e.currentTarget;
        btn.classList.add('copied');
        btn.innerHTML = '<i class="ti ti-check"></i> 복사됨';
        UI.toast('MD가 클립보드에 복사되었습니다', 'success');
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = '<i class="ti ti-copy"></i> 복사';
        }, 1500);
      });
    });
    
    document.getElementById('edit-md-btn').addEventListener('click', () => toggleMDEdit(style));
    document.getElementById('claude-improve-btn').addEventListener('click', () => showClaudeImprove(style));
  }

  function toggleMDEdit(style) {
    const contentEl = document.getElementById('md-content');
    const btn = document.getElementById('edit-md-btn');
    const md = style.md_templates[state.currentMDTab.platform][state.currentMDTab.category];
    
    if (!state.isEditingMD) {
      // 편집 모드 진입
      contentEl.contentEditable = 'true';
      contentEl.focus();
      btn.classList.add('editing');
      btn.innerHTML = '<i class="ti ti-check"></i> 저장';
      state.isEditingMD = true;
      
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'action-btn';
      cancelBtn.id = 'cancel-md-btn';
      cancelBtn.innerHTML = '<i class="ti ti-x"></i> 취소';
      btn.parentElement.insertBefore(cancelBtn, btn);
      cancelBtn.addEventListener('click', () => {
        contentEl.textContent = md.md_content;
        contentEl.contentEditable = 'false';
        btn.classList.remove('editing');
        btn.innerHTML = '<i class="ti ti-edit"></i> 편집';
        state.isEditingMD = false;
        cancelBtn.remove();
      });
    } else {
      // 저장
      const newContent = contentEl.textContent;
      saveMDEdit(md.md_id, newContent, style);
    }
  }

  async function saveMDEdit(mdId, newContent, style) {
    try {
      await API.updateMD(mdId, { md_content: newContent });
      UI.toast('MD가 저장되었습니다', 'success');
      // 데이터 재로딩
      const data = await API.getAll();
      state.styles = data.styles;
      state.mdTemplates = data.md_templates;
      state.isEditingMD = false;
      const detail = await API.getStyleDetail(style.style_id);
      renderDetail(detail);
    } catch (err) {
      UI.toast('저장 실패: ' + err.message, 'error');
    }
  }

  function showClaudeImprove(style) {
    const md = style.md_templates[state.currentMDTab.platform][state.currentMDTab.category];
    const promptText = `다음 PowerPoint MD 템플릿을 더 정교하고 실용적으로 개선해주세요.

**스타일 정보**
- 스타일명: ${style.style_name}
- Primary 색상: ${style.primary_color}
- Secondary 색상: ${style.secondary_color}
- 폰트: ${style.heading_font} (제목), ${style.body_font} (본문)
- 용도: ${state.currentMDTab.category}

**현재 MD 템플릿**
\`\`\`markdown
${md.md_content}
\`\`\`

**개선 요청사항**
- 더 구체적인 placeholder 추가
- 시각적 일관성 강조
- 실무에서 바로 활용 가능한 형태로 다듬기

개선된 MD만 반환해주세요 (설명 없이).`;

    const body = `
      <p style="font-size: 13px; color: var(--color-text-secondary); margin-bottom: 12px;">
        아래 프롬프트를 복사해서 Claude.ai에 붙여넣고, 개선된 결과를 다시 가져와 저장하세요.
      </p>
      
      <div class="form-row">
        <div class="form-label">1단계: Claude.ai에 보낼 프롬프트</div>
        <textarea class="form-textarea" id="claude-prompt" readonly style="height: 240px;">${UI.escapeHtml(promptText)}</textarea>
        <button class="btn btn-sm" id="copy-prompt-btn" style="margin-top: 8px;">
          <i class="ti ti-copy"></i> 프롬프트 복사
        </button>
        <a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn btn-sm" style="margin-top: 8px; margin-left: 4px;">
          <i class="ti ti-external-link"></i> Claude.ai 열기
        </a>
      </div>
      
      <div class="form-row">
        <div class="form-label">2단계: Claude의 개선된 결과를 여기에 붙여넣기</div>
        <textarea class="form-textarea" id="improved-md" placeholder="개선된 MD를 붙여넣으세요..." style="height: 200px;"></textarea>
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-improve">취소</button>
      <button class="btn btn-primary" id="apply-improve">적용 (덮어쓰기)</button>
    `;
    
    const modal = UI.showModal({
      title: 'Claude로 MD 개선',
      body,
      footer
    });
    
    document.getElementById('copy-prompt-btn').addEventListener('click', () => {
      UI.copyToClipboard(promptText).then(() => UI.toast('프롬프트 복사됨', 'success'));
    });
    
    document.getElementById('cancel-improve').addEventListener('click', modal.close);
    
    document.getElementById('apply-improve').addEventListener('click', async () => {
      const newContent = document.getElementById('improved-md').value.trim();
      if (!newContent) {
        UI.toast('개선된 MD를 입력하세요', 'error');
        return;
      }
      
      try {
        await API.updateMD(md.md_id, { 
          md_content: newContent,
          version: incrementVersion(md.version || '1.0')
        });
        UI.toast('MD가 업데이트되었습니다', 'success');
        modal.close();
        const data = await API.getAll();
        state.styles = data.styles;
        state.mdTemplates = data.md_templates;
        const detail = await API.getStyleDetail(style.style_id);
        renderDetail(detail);
      } catch (err) {
        UI.toast('저장 실패: ' + err.message, 'error');
      }
    });
  }

  function incrementVersion(v) {
    const parts = String(v).split('.');
    if (parts.length >= 2) {
      parts[1] = String(Number(parts[1]) + 1);
      return parts.join('.');
    }
    return '1.1';
  }

  // ===== 갤러리로 돌아가기 =====
  function backToGallery() {
    state.currentStyleId = null;
    document.getElementById('filter-bar').classList.remove('hidden');
    renderGallery();
  }

  // ===== 새 스타일 추가 폼 =====
  function showAddStyleForm() {
    const useCaseOpts = (state.categories.use_case || []).map(u => 
      `<label style="display: inline-flex; align-items: center; gap: 4px; margin: 4px 8px 4px 0; font-size: 12px;">
        <input type="checkbox" name="use_cases" value="${u.value}" /> ${UI.escapeHtml(u.label_ko)}
      </label>`
    ).join('');
    
    const body = `
      <div class="form-row two-col">
        <div>
          <label class="form-label">Style ID <span class="required">*</span></label>
          <input class="form-input" id="f_style_id" placeholder="dl_new_v1" />
          <div class="form-helper">고유한 영문+숫자 (변경 불가)</div>
        </div>
        <div>
          <label class="form-label">스타일명 <span class="required">*</span></label>
          <input class="form-input" id="f_style_name" placeholder="새 스타일" />
        </div>
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">Primary 색상 <span class="required">*</span></label>
          <div class="form-color-input">
            <input type="color" id="f_primary_color_picker" value="#86BC25" />
            <input class="form-input" id="f_primary_color" value="#86BC25" />
          </div>
        </div>
        <div>
          <label class="form-label">Secondary 색상 <span class="required">*</span></label>
          <div class="form-color-input">
            <input type="color" id="f_secondary_color_picker" value="#0076A8" />
            <input class="form-input" id="f_secondary_color" value="#0076A8" />
          </div>
        </div>
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">Background 색상</label>
          <div class="form-color-input">
            <input type="color" id="f_bg_color_picker" value="#FFFFFF" />
            <input class="form-input" id="f_bg_color" value="#FFFFFF" />
          </div>
        </div>
        <div>
          <label class="form-label">Text 색상</label>
          <div class="form-color-input">
            <input type="color" id="f_text_color_picker" value="#000000" />
            <input class="form-input" id="f_text_color" value="#000000" />
          </div>
        </div>
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">제목 폰트</label>
          <input class="form-input" id="f_heading_font" placeholder="Open Sans" />
        </div>
        <div>
          <label class="form-label">본문 폰트</label>
          <input class="form-input" id="f_body_font" placeholder="Calibri" />
        </div>
      </div>
      
      <div class="form-row">
        <label class="form-label">마스터 레이아웃 설명</label>
        <input class="form-input" id="f_master_desc" placeholder="16:9, 상단 로고, 하단 페이지 번호" />
      </div>
      
      <div class="form-row">
        <label class="form-label">용도 (복수 선택)</label>
        <div>${useCaseOpts}</div>
      </div>
      
      <div class="form-row">
        <label class="form-label">태그 (쉼표 구분)</label>
        <input class="form-input" id="f_tags" placeholder="corporate, green, minimal" />
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-add">취소</button>
      <button class="btn btn-primary" id="submit-add">추가</button>
    `;
    
    const modal = UI.showModal({ title: '새 스타일 추가', body, footer });
    
    // 색상 픽커와 텍스트 동기화
    ['primary', 'secondary', 'bg', 'text'].forEach(key => {
      const picker = document.getElementById(`f_${key}_color_picker`);
      const input = document.getElementById(`f_${key}_color`);
      picker.addEventListener('input', (e) => input.value = e.target.value.toUpperCase());
      input.addEventListener('input', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) picker.value = e.target.value;
      });
    });
    
    document.getElementById('cancel-add').addEventListener('click', modal.close);
    document.getElementById('submit-add').addEventListener('click', async () => {
      const styleId = document.getElementById('f_style_id').value.trim();
      const styleName = document.getElementById('f_style_name').value.trim();
      
      if (!styleId || !styleName) {
        UI.toast('Style ID와 스타일명은 필수입니다', 'error');
        return;
      }
      if (!/^[a-z0-9_]+$/.test(styleId)) {
        UI.toast('Style ID는 영소문자, 숫자, 언더스코어만 사용 가능', 'error');
        return;
      }
      
      const useCases = Array.from(document.querySelectorAll('input[name="use_cases"]:checked')).map(c => c.value);
      const tags = document.getElementById('f_tags').value.split(',').map(t => t.trim()).filter(Boolean);
      
      const newStyle = {
        style_id: styleId,
        style_name: styleName,
        primary_color: document.getElementById('f_primary_color').value,
        secondary_color: document.getElementById('f_secondary_color').value,
        bg_color: document.getElementById('f_bg_color').value,
        text_color: document.getElementById('f_text_color').value,
        heading_font: document.getElementById('f_heading_font').value || 'Calibri',
        body_font: document.getElementById('f_body_font').value || 'Calibri',
        master_desc: document.getElementById('f_master_desc').value,
        use_cases: useCases,
        tags: tags
      };
      
      try {
        await API.addStyle(newStyle);
        UI.toast('스타일이 추가되었습니다', 'success');
        modal.close();
        const data = await API.getAll();
        state.styles = data.styles;
        state.mdTemplates = data.md_templates;
        renderGallery();
      } catch (err) {
        UI.toast('추가 실패: ' + err.message, 'error');
      }
    });
  }

  // ===== 스타일 편집 폼 =====
  function showEditStyleForm(style) {
    const useCases = Array.isArray(style.use_cases) ? style.use_cases : [];
    const tags = Array.isArray(style.tags) ? style.tags : [];
    
    const useCaseOpts = (state.categories.use_case || []).map(u => 
      `<label style="display: inline-flex; align-items: center; gap: 4px; margin: 4px 8px 4px 0; font-size: 12px;">
        <input type="checkbox" name="use_cases" value="${u.value}" ${useCases.includes(u.value) ? 'checked' : ''}/> 
        ${UI.escapeHtml(u.label_ko)}
      </label>`
    ).join('');
    
    const body = `
      <div class="form-row">
        <label class="form-label">Style ID</label>
        <input class="form-input" value="${UI.escapeHtml(style.style_id)}" disabled style="opacity: 0.6;" />
        <div class="form-helper">변경 불가</div>
      </div>
      
      <div class="form-row">
        <label class="form-label">스타일명</label>
        <input class="form-input" id="e_style_name" value="${UI.escapeHtml(style.style_name)}" />
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">Primary 색상</label>
          <div class="form-color-input">
            <input type="color" id="e_primary_color_picker" value="${UI.escapeHtml(style.primary_color)}" />
            <input class="form-input" id="e_primary_color" value="${UI.escapeHtml(style.primary_color)}" />
          </div>
        </div>
        <div>
          <label class="form-label">Secondary 색상</label>
          <div class="form-color-input">
            <input type="color" id="e_secondary_color_picker" value="${UI.escapeHtml(style.secondary_color)}" />
            <input class="form-input" id="e_secondary_color" value="${UI.escapeHtml(style.secondary_color)}" />
          </div>
        </div>
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">Background 색상</label>
          <div class="form-color-input">
            <input type="color" id="e_bg_color_picker" value="${UI.escapeHtml(style.bg_color)}" />
            <input class="form-input" id="e_bg_color" value="${UI.escapeHtml(style.bg_color)}" />
          </div>
        </div>
        <div>
          <label class="form-label">Text 색상</label>
          <div class="form-color-input">
            <input type="color" id="e_text_color_picker" value="${UI.escapeHtml(style.text_color)}" />
            <input class="form-input" id="e_text_color" value="${UI.escapeHtml(style.text_color)}" />
          </div>
        </div>
      </div>
      
      <div class="form-row two-col">
        <div>
          <label class="form-label">제목 폰트</label>
          <input class="form-input" id="e_heading_font" value="${UI.escapeHtml(style.heading_font)}" />
        </div>
        <div>
          <label class="form-label">본문 폰트</label>
          <input class="form-input" id="e_body_font" value="${UI.escapeHtml(style.body_font)}" />
        </div>
      </div>
      
      <div class="form-row">
        <label class="form-label">마스터 레이아웃 설명</label>
        <input class="form-input" id="e_master_desc" value="${UI.escapeHtml(style.master_desc || '')}" />
      </div>
      
      <div class="form-row">
        <label class="form-label">용도</label>
        <div>${useCaseOpts}</div>
      </div>
      
      <div class="form-row">
        <label class="form-label">태그 (쉼표 구분)</label>
        <input class="form-input" id="e_tags" value="${UI.escapeHtml(tags.join(', '))}" />
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-edit">취소</button>
      <button class="btn btn-primary" id="submit-edit">저장</button>
    `;
    
    const modal = UI.showModal({ title: '스타일 편집', body, footer });
    
    ['primary', 'secondary', 'bg', 'text'].forEach(key => {
      const picker = document.getElementById(`e_${key}_color_picker`);
      const input = document.getElementById(`e_${key}_color`);
      picker.addEventListener('input', (e) => input.value = e.target.value.toUpperCase());
      input.addEventListener('input', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) picker.value = e.target.value;
      });
    });
    
    document.getElementById('cancel-edit').addEventListener('click', modal.close);
    document.getElementById('submit-edit').addEventListener('click', async () => {
      const updates = {
        style_name: document.getElementById('e_style_name').value.trim(),
        primary_color: document.getElementById('e_primary_color').value,
        secondary_color: document.getElementById('e_secondary_color').value,
        bg_color: document.getElementById('e_bg_color').value,
        text_color: document.getElementById('e_text_color').value,
        heading_font: document.getElementById('e_heading_font').value,
        body_font: document.getElementById('e_body_font').value,
        master_desc: document.getElementById('e_master_desc').value,
        use_cases: Array.from(document.querySelectorAll('input[name="use_cases"]:checked')).map(c => c.value).join(','),
        tags: document.getElementById('e_tags').value.split(',').map(t => t.trim()).filter(Boolean).join(',')
      };
      
      try {
        await API.updateStyle(style.style_id, updates);
        UI.toast('스타일이 저장되었습니다', 'success');
        modal.close();
        const data = await API.getAll();
        state.styles = data.styles;
        state.mdTemplates = data.md_templates;
        const detail = await API.getStyleDetail(style.style_id);
        renderDetail(detail);
      } catch (err) {
        UI.toast('저장 실패: ' + err.message, 'error');
      }
    });
  }

  // ===== MD 추가 =====
  function showAddMDForm(styleId) {
    const platforms = state.categories.platform || [];
    const cats = state.categories.category || [];
    
    const body = `
      <div class="form-row two-col">
        <div>
          <label class="form-label">플랫폼 <span class="required">*</span></label>
          <select class="form-select" id="m_platform">
            ${platforms.map(p => `<option value="${p.value}">${UI.escapeHtml(p.label_ko)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="form-label">카테고리 <span class="required">*</span></label>
          <select class="form-select" id="m_category">
            ${cats.map(c => `<option value="${c.value}">${UI.escapeHtml(c.label_ko)}</option>`).join('')}
          </select>
        </div>
      </div>
      
      <div class="form-row">
        <label class="form-label">설명</label>
        <input class="form-input" id="m_description" placeholder="이 MD의 용도" />
      </div>
      
      <div class="form-row">
        <label class="form-label">MD 내용 <span class="required">*</span></label>
        <textarea class="form-textarea" id="m_content" placeholder="# 슬라이드 제목&#10;..." style="height: 240px;"></textarea>
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-md">취소</button>
      <button class="btn btn-primary" id="submit-md">추가</button>
    `;
    
    const modal = UI.showModal({ title: 'MD 템플릿 추가', body, footer });
    
    document.getElementById('cancel-md').addEventListener('click', modal.close);
    document.getElementById('submit-md').addEventListener('click', async () => {
      const md_content = document.getElementById('m_content').value.trim();
      if (!md_content) {
        UI.toast('MD 내용은 필수입니다', 'error');
        return;
      }
      
      const md = {
        style_id: styleId,
        platform: document.getElementById('m_platform').value,
        category: document.getElementById('m_category').value,
        description: document.getElementById('m_description').value,
        md_content,
        version: '1.0'
      };
      
      try {
        await API.addMD(md);
        UI.toast('MD가 추가되었습니다', 'success');
        modal.close();
        const data = await API.getAll();
        state.styles = data.styles;
        state.mdTemplates = data.md_templates;
        const detail = await API.getStyleDetail(styleId);
        state.currentMDTab.platform = md.platform;
        state.currentMDTab.category = md.category;
        renderDetail(detail);
      } catch (err) {
        UI.toast('추가 실패: ' + err.message, 'error');
      }
    });
  }

  async function deleteStyle(styleId) {
    const ok = await UI.confirm(
      `"${styleId}" 스타일을 비활성화하시겠습니까?\n(데이터는 보존되며, is_active=FALSE로 변경됩니다)`,
      { title: '스타일 삭제', confirmText: '삭제', danger: true }
    );
    if (!ok) return;
    
    try {
      await API.deleteStyle(styleId);
      UI.toast('스타일이 삭제되었습니다', 'success');
      const data = await API.getAll();
      state.styles = data.styles;
      state.mdTemplates = data.md_templates;
      backToGallery();
    } catch (err) {
      UI.toast('삭제 실패: ' + err.message, 'error');
    }
  }

  // ===== Claude 분석 (이미지 → 스타일) =====
  function showClaudeAnalyze() {
    const promptText = `다음 PowerPoint 슬라이드 이미지를 분석하여 아래 JSON 형식으로만 답변해주세요.
설명이나 markdown 코드블럭 없이 순수 JSON만 반환해주세요.

{
  "style": {
    "style_id": "고유_ID_영문소문자_언더스코어 (예: client_modern_v1)",
    "style_name": "스타일명 (한글 가능)",
    "primary_color": "#RRGGBB (가장 주요한 색상)",
    "secondary_color": "#RRGGBB (보조 색상)",
    "bg_color": "#RRGGBB (배경 색상)",
    "text_color": "#RRGGBB (본문 텍스트 색상)",
    "heading_font": "제목 폰트명 (가능한 추정)",
    "body_font": "본문 폰트명 (가능한 추정)",
    "master_desc": "마스터 레이아웃 한 줄 설명 (예: 16:9, 상단 로고, 하단 페이지 번호)",
    "use_cases": ["executive", "proposal"],
    "tags": ["corporate", "green", "minimal"]
  },
  "md_templates": {
    "claude_for_ppt": {
      "cover": "표지 슬라이드용 MD 템플릿 전체 텍스트",
      "toc": "목차 슬라이드용 MD",
      "divider": "간지 슬라이드용 MD",
      "chart": "차트 슬라이드용 MD",
      "full_style": "전체 스타일 가이드 MD"
    },
    "skywork": {
      "cover": "Skywork용 표지 MD",
      "full_style": "Skywork용 전체 스타일 MD"
    }
  }
}

use_cases 가능값: executive, proposal, audit, risk, training, monitoring, internal_control`;

    const body = `
      <p style="font-size: 13px; color: var(--color-text-secondary); margin-bottom: 16px;">
        PPT 슬라이드 이미지를 Claude.ai에서 분석한 결과를 등록합니다.
      </p>
      
      <div class="form-row">
        <div class="form-label">1단계: Claude.ai에서 분석 시작</div>
        <ol style="font-size: 13px; line-height: 1.8; padding-left: 20px; color: var(--color-text-secondary);">
          <li>아래 프롬프트를 복사</li>
          <li>Claude.ai 새 대화 열기</li>
          <li>분석할 PPT 슬라이드 <strong>이미지 첨부</strong> + 프롬프트 붙여넣기</li>
          <li>Claude의 JSON 응답을 복사하여 2단계에 붙여넣기</li>
        </ol>
        
        <textarea class="form-textarea" id="analyze-prompt" readonly style="height: 180px; margin-top: 8px;">${UI.escapeHtml(promptText)}</textarea>
        
        <div style="display: flex; gap: 8px; margin-top: 8px;">
          <button class="btn btn-sm" id="copy-analyze-prompt">
            <i class="ti ti-copy"></i> 프롬프트 복사
          </button>
          <a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn btn-sm">
            <i class="ti ti-external-link"></i> Claude.ai 열기
          </a>
        </div>
      </div>
      
      <div class="form-row">
        <label class="form-label">2단계: Claude의 JSON 응답 붙여넣기</label>
        <textarea class="form-textarea" id="analyze-result" placeholder='{ "style": { ... }, "md_templates": { ... } }' style="height: 180px;"></textarea>
        <div class="form-helper">붙여넣은 JSON을 검증한 후 Sheets에 등록합니다.</div>
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-analyze">취소</button>
      <button class="btn" id="validate-analyze"><i class="ti ti-circle-check"></i> 검증</button>
      <button class="btn btn-primary" id="apply-analyze" disabled>등록</button>
    `;
    
    const modal = UI.showModal({ title: 'Claude로 슬라이드 분석', body, footer });
    
    document.getElementById('copy-analyze-prompt').addEventListener('click', () => {
      UI.copyToClipboard(promptText).then(() => UI.toast('프롬프트 복사됨', 'success'));
    });
    
    document.getElementById('cancel-analyze').addEventListener('click', modal.close);
    
    let validatedPayload = null;
    
    document.getElementById('validate-analyze').addEventListener('click', () => {
      const raw = document.getElementById('analyze-result').value.trim();
      if (!raw) {
        UI.toast('JSON을 입력하세요', 'error');
        return;
      }
      
      try {
        // 코드블럭 마크 제거
        const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        
        if (!parsed.style || !parsed.style.style_id) {
          throw new Error('style.style_id가 없습니다');
        }
        if (!parsed.md_templates) {
          throw new Error('md_templates가 없습니다');
        }
        
        validatedPayload = parsed;
        document.getElementById('apply-analyze').disabled = false;
        UI.toast(`검증 성공: ${parsed.style.style_name} (${Object.keys(parsed.md_templates).reduce((sum, p) => sum + Object.keys(parsed.md_templates[p]).length, 0)}개 MD)`, 'success');
      } catch (err) {
        UI.toast('JSON 형식 오류: ' + err.message, 'error');
        validatedPayload = null;
      }
    });
    
    document.getElementById('apply-analyze').addEventListener('click', async () => {
      if (!validatedPayload) return;
      
      try {
        await API.addBulkFromClaude(validatedPayload);
        UI.toast('새 스타일이 등록되었습니다', 'success');
        modal.close();
        const data = await API.getAll();
        state.styles = data.styles;
        state.mdTemplates = data.md_templates;
        renderGallery();
      } catch (err) {
        UI.toast('등록 실패: ' + err.message, 'error');
      }
    });
  }

  // ===== 설정 모달 =====
  function showSettings() {
    const status = API.getStatus();
    
    const body = `
      <div class="form-row">
        <label class="form-label">Apps Script 웹 앱 URL</label>
        <input class="form-input" id="cfg_url" placeholder="https://script.google.com/macros/s/.../exec" 
               value="${UI.escapeHtml(localStorage.getItem(API.STORAGE_KEYS.API_URL) || '')}" />
        <div class="form-helper">비워두면 데모 모드 (LocalStorage)로 동작</div>
      </div>
      
      <div class="form-row">
        <label class="form-label">API 토큰 (쓰기 작업용)</label>
        <input class="form-input" id="cfg_token" type="password" placeholder="비밀 토큰" 
               value="${UI.escapeHtml(localStorage.getItem(API.STORAGE_KEYS.API_TOKEN) || '')}" />
        <div class="form-helper">Apps Script의 API_TOKEN과 동일하게 입력</div>
      </div>
      
      <div style="background: var(--color-bg-secondary); padding: 12px; border-radius: var(--border-radius-md); font-size: 12px; color: var(--color-text-secondary);">
        <div style="margin-bottom: 4px;"><strong>현재 모드:</strong> ${status.mode === 'demo' ? '데모 (LocalStorage)' : 'Sheets 연결됨'}</div>
        <div>${status.apiUrl ? `URL: ${UI.escapeHtml(status.apiUrl)}` : '데모 모드에서는 변경사항이 브라우저 LocalStorage에 저장됩니다.'}</div>
      </div>
      
      <div style="margin-top: 16px; display: flex; gap: 8px;">
        <button class="btn btn-sm" id="cfg_test"><i class="ti ti-plug"></i> 연결 테스트</button>
        <button class="btn btn-sm" id="cfg_reset"><i class="ti ti-refresh"></i> 데모 데이터 초기화</button>
      </div>
    `;
    
    const footer = `
      <button class="btn" id="cancel-cfg">취소</button>
      <button class="btn btn-primary" id="save-cfg">저장</button>
    `;
    
    const modal = UI.showModal({ title: '설정', body, footer });
    
    document.getElementById('cfg_test').addEventListener('click', async () => {
      const url = document.getElementById('cfg_url').value.trim();
      if (!url) {
        UI.toast('URL을 입력하세요', 'error');
        return;
      }
      try {
        const testUrl = new URL(url);
        testUrl.searchParams.append('action', 'health');
        const res = await fetch(testUrl.toString());
        const data = await res.json();
        if (data.success) {
          UI.toast('연결 성공!', 'success');
        } else {
          UI.toast('연결 실패: ' + (data.error || ''), 'error');
        }
      } catch (err) {
        UI.toast('연결 실패: ' + err.message, 'error');
      }
    });
    
    document.getElementById('cfg_reset').addEventListener('click', async () => {
      const ok = await UI.confirm('데모 데이터를 초기 상태로 되돌립니다. 계속하시겠습니까?', { danger: true });
      if (ok) {
        API.resetDemoData();
        UI.toast('데모 데이터가 초기화되었습니다', 'success');
        modal.close();
        init();
      }
    });
    
    document.getElementById('cancel-cfg').addEventListener('click', modal.close);
    document.getElementById('save-cfg').addEventListener('click', async () => {
      const url = document.getElementById('cfg_url').value.trim();
      const token = document.getElementById('cfg_token').value.trim();
      
      API.configure(url, token);
      UI.toast('설정이 저장되었습니다', 'success');
      modal.close();
      updateConnectionStatus();
      init();
    });
  }

  // ===== 글로벌 이벤트 =====
  function bindGlobalEvents() {
    document.getElementById('btn-add-style').addEventListener('click', showAddStyleForm);
    document.getElementById('btn-claude-analyze').addEventListener('click', showClaudeAnalyze);
    document.getElementById('btn-settings').addEventListener('click', showSettings);
    document.getElementById('btn-theme').addEventListener('click', () => {
      UI.toggleTheme();
      updateThemeIcon();
    });
    
    updateThemeIcon();
  }

  function updateThemeIcon() {
    const btn = document.getElementById('btn-theme');
    if (!btn) return;
    btn.innerHTML = UI.getTheme() === 'dark' 
      ? '<i class="ti ti-sun"></i>' 
      : '<i class="ti ti-moon"></i>';
  }

  return { init };
})();

// 시작
document.addEventListener('DOMContentLoaded', App.init);
