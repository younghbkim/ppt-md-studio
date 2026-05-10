/* ============================================================
   PPT MD Studio - API Module
   ============================================================
   Apps Script와 통신. 설정 없으면 데모 모드로 자동 전환.
   ============================================================ */

const API = (() => {
  // ===== 설정 =====
  const STORAGE_KEYS = {
    API_URL: 'ppt_md_studio_api_url',
    API_TOKEN: 'ppt_md_studio_token',
    THEME: 'ppt_md_studio_theme',
    DEMO_MODE: 'ppt_md_studio_demo'
  };

  let apiUrl = localStorage.getItem(STORAGE_KEYS.API_URL) || '';
  let apiToken = localStorage.getItem(STORAGE_KEYS.API_TOKEN) || '';
  let isDemoMode = localStorage.getItem(STORAGE_KEYS.DEMO_MODE) === 'true' || !apiUrl;

  // ===== 데모 데이터 (Apps Script 미설정 시 사용) =====
  const DEMO_DATA = {
    styles: [
      {
        style_id: 'dl_exec_v1',
        style_name: 'Deloitte Executive Green',
        primary_color: '#86BC25',
        secondary_color: '#0076A8',
        bg_color: '#FFFFFF',
        text_color: '#000000',
        heading_font: 'Open Sans',
        body_font: 'Calibri',
        master_desc: '16:9, 상단 로고, 하단 페이지 번호',
        use_cases: ['executive', 'proposal'],
        tags: ['corporate', 'green', 'minimal'],
        is_active: 'TRUE',
        created_at: '2026-05-10',
        updated_at: '2026-05-10'
      },
      {
        style_id: 'audit_navy_v1',
        style_name: 'Internal Audit Navy',
        primary_color: '#0C2340',
        secondary_color: '#C8102E',
        bg_color: '#F5F5F5',
        text_color: '#1A1A1A',
        heading_font: 'Calibri',
        body_font: 'Calibri',
        master_desc: '16:9, 좌측 사이드바, 상단 헤더',
        use_cases: ['audit', 'executive'],
        tags: ['formal', 'navy', 'audit'],
        is_active: 'TRUE',
        created_at: '2026-05-10',
        updated_at: '2026-05-10'
      },
      {
        style_id: 'risk_modern_v1',
        style_name: 'Risk Management Modern',
        primary_color: '#2E3440',
        secondary_color: '#88C0D0',
        bg_color: '#ECEFF4',
        text_color: '#2E3440',
        heading_font: 'Pretendard',
        body_font: 'Pretendard',
        master_desc: '16:9, 미니멀, 큰 여백',
        use_cases: ['proposal', 'training'],
        tags: ['modern', 'minimal', 'risk'],
        is_active: 'TRUE',
        created_at: '2026-05-10',
        updated_at: '2026-05-10'
      },
      {
        style_id: 'training_warm_v1',
        style_name: 'Training Warm Beige',
        primary_color: '#8B5A3C',
        secondary_color: '#D4A574',
        bg_color: '#FAF7F2',
        text_color: '#3D2817',
        heading_font: 'Noto Sans KR',
        body_font: 'Noto Sans KR',
        master_desc: '16:9, 따뜻한 톤, 친근함',
        use_cases: ['training'],
        tags: ['warm', 'friendly', 'training'],
        is_active: 'TRUE',
        created_at: '2026-05-10',
        updated_at: '2026-05-10'
      }
    ],
    md_templates: [
      { md_id: 'md001', style_id: 'dl_exec_v1', platform: 'claude_for_ppt', category: 'cover',
        md_content: '# 표지 슬라이드\n\n**제목**: {프로젝트명}\n**부제**: {부제목}\n**작성자**: Deloitte Korea\n**날짜**: {YYYY-MM-DD}\n\n[스타일]\n- 배경: 흰색 (#FFFFFF)\n- 제목 색상: #86BC25 (Deloitte Green)\n- 폰트: Open Sans Bold 44pt\n- 좌측 상단 Deloitte 로고',
        description: '딜로이트 표준 표지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md002', style_id: 'dl_exec_v1', platform: 'claude_for_ppt', category: 'toc',
        md_content: '# 목차\n\n[스타일]\n- 좌측 정렬, 큰 번호 (#86BC25)\n- 항목 텍스트 #000000, Calibri 20pt\n- 우측 1/3은 여백',
        description: '목차 슬라이드', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md003', style_id: 'dl_exec_v1', platform: 'claude_for_ppt', category: 'divider',
        md_content: '# 간지 슬라이드\n\n**섹션 번호**: 01\n**섹션명**: {섹션 제목}\n\n[스타일]\n- 전면 #86BC25 배경\n- 흰색 텍스트, Open Sans Bold 60pt',
        description: '섹션 구분 간지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md004', style_id: 'dl_exec_v1', platform: 'claude_for_ppt', category: 'chart',
        md_content: '# 차트 슬라이드\n\n[스타일]\n- 막대/라인 차트\n- 주요 색: #86BC25, 보조: #0076A8\n- 축 라벨 11pt, 데이터 라벨 강조',
        description: '차트 스타일', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md005', style_id: 'dl_exec_v1', platform: 'claude_for_ppt', category: 'full_style',
        md_content: '# 전체 슬라이드 스타일 가이드\n\n## 색상 테마\n- Primary: #86BC25\n- Secondary: #0076A8\n- Background: #FFFFFF\n- Text: #000000\n\n## 폰트\n- 제목: Open Sans Bold\n- 본문: Calibri Regular\n\n## 레이아웃\n- 16:9, 상단 로고, 하단 페이지 번호\n- 좌측 정렬 기본',
        description: '전체 통합 스타일', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md006', style_id: 'dl_exec_v1', platform: 'skywork', category: 'cover',
        md_content: '[Skywork 표지]\n색상테마: 딜로이트 그린\n메인컬러: #86BC25\n폰트: Open Sans\n레이아웃: 좌측정렬',
        description: 'Skywork 표지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md007', style_id: 'dl_exec_v1', platform: 'skywork', category: 'full_style',
        md_content: '[Skywork 전체 스타일]\n프라이머리: #86BC25\n세컨더리: #0076A8\n폰트헤딩: Open Sans Bold\n폰트바디: Calibri',
        description: 'Skywork 전체 스타일', version: '1.0', is_active: 'TRUE' },
      
      { md_id: 'md008', style_id: 'audit_navy_v1', platform: 'claude_for_ppt', category: 'cover',
        md_content: '# 감사보고서 표지\n\n**감사 대상**: {대상 부서}\n**감사 기간**: {YYYY.MM ~ YYYY.MM}\n**감사 책임자**: {이름}\n\n[스타일]\n- 배경 #0C2340 (Navy)\n- 제목 흰색, Calibri Bold 40pt\n- 우하단 #C8102E 액센트',
        description: '감사보고 표지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md009', style_id: 'audit_navy_v1', platform: 'claude_for_ppt', category: 'full_style',
        md_content: '# 감사보고 스타일 가이드\n\n## 색상\n- Primary: #0C2340 (Navy)\n- Accent: #C8102E (Red)\n- Background: #F5F5F5\n\n## 폰트\n- 모든 텍스트: Calibri\n- 제목 Bold, 본문 Regular\n\n## 레이아웃\n- 좌측 사이드바, 상단 헤더\n- 격식있는 분위기',
        description: '감사보고 전체 스타일', version: '1.0', is_active: 'TRUE' },
      
      { md_id: 'md010', style_id: 'risk_modern_v1', platform: 'claude_for_ppt', category: 'cover',
        md_content: '# 리스크 관리 표지\n\n**제목**: {프로젝트명}\n**부제**: 리스크 식별 및 대응 방안\n\n[스타일]\n- 배경 #ECEFF4\n- 제목 #2E3440, Pretendard Bold 48pt\n- 우측 #88C0D0 액센트 라인',
        description: '리스크 관리 표지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md011', style_id: 'risk_modern_v1', platform: 'claude_for_ppt', category: 'full_style',
        md_content: '# 모던 리스크 스타일 가이드\n\n## 색상 (Nord 기반)\n- Primary: #2E3440\n- Accent: #88C0D0\n- Background: #ECEFF4\n\n## 폰트\n- Pretendard (한글 최적화)\n\n## 분위기\n- 미니멀, 큰 여백, 모던',
        description: '모던 리스크 전체 스타일', version: '1.0', is_active: 'TRUE' },
      
      { md_id: 'md012', style_id: 'training_warm_v1', platform: 'claude_for_ppt', category: 'cover',
        md_content: '# 교육 자료 표지\n\n**과정명**: {교육명}\n**대상**: {수강 대상}\n\n[스타일]\n- 배경 #FAF7F2\n- 제목 #8B5A3C, Noto Sans KR Bold 42pt\n- 따뜻하고 친근한 분위기',
        description: '교육 자료 표지', version: '1.0', is_active: 'TRUE' },
      { md_id: 'md013', style_id: 'training_warm_v1', platform: 'claude_for_ppt', category: 'full_style',
        md_content: '# 교육 자료 스타일 가이드\n\n## 색상\n- Primary: #8B5A3C (Warm Brown)\n- Accent: #D4A574 (Beige)\n- Background: #FAF7F2\n\n## 폰트\n- Noto Sans KR (한글 가독성)\n\n## 분위기\n- 따뜻함, 친근함, 학습 부담 완화',
        description: '교육 자료 전체 스타일', version: '1.0', is_active: 'TRUE' }
    ],
    categories: {
      platform: [
        { value: 'claude_for_ppt', label_ko: 'Claude for PPT', order: 1 },
        { value: 'skywork', label_ko: 'Skywork', order: 2 }
      ],
      category: [
        { value: 'cover', label_ko: '표지', order: 1 },
        { value: 'toc', label_ko: '목차', order: 2 },
        { value: 'divider', label_ko: '간지', order: 3 },
        { value: 'chart', label_ko: '차트', order: 4 },
        { value: 'logo', label_ko: '로고', order: 5 },
        { value: 'font', label_ko: '폰트', order: 6 },
        { value: 'full_style', label_ko: '전체 스타일', order: 7 }
      ],
      use_case: [
        { value: 'executive', label_ko: '경영진 보고', order: 1 },
        { value: 'proposal', label_ko: '제안서', order: 2 },
        { value: 'audit', label_ko: '감사 보고', order: 3 },
        { value: 'risk', label_ko: '리스크 관리', order: 4 },
        { value: 'training', label_ko: '교육', order: 5 },
        { value: 'monitoring', label_ko: '상시 모니터링', order: 6 },
        { value: 'internal_control', label_ko: '내부통제', order: 7 }
      ]
    }
  };

  // ===== HTTP 호출 =====
  async function get(action, params = {}) {
    if (isDemoMode) return demoGet(action, params);
    
    const url = new URL(apiUrl);
    url.searchParams.append('action', action);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') url.searchParams.append(k, v);
    });
    
    try {
      const res = await fetch(url.toString());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'API request failed');
      return data.data;
    } catch (err) {
      console.error('API GET error:', err);
      throw err;
    }
  }

  async function post(action, payload = {}) {
    if (isDemoMode) return demoPost(action, payload);
    
    if (!apiToken) throw new Error('API 토큰이 설정되지 않았습니다');
    
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Apps Script CORS 회피
        body: JSON.stringify({ action, token: apiToken, ...payload })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'API request failed');
      return data.data;
    } catch (err) {
      console.error('API POST error:', err);
      throw err;
    }
  }

  // ===== 데모 모드 (LocalStorage 기반) =====
  function loadDemoData() {
    const stored = localStorage.getItem('ppt_md_studio_demo_data');
    if (stored) {
      try { return JSON.parse(stored); } catch (e) {}
    }
    return JSON.parse(JSON.stringify(DEMO_DATA));
  }

  function saveDemoData(data) {
    localStorage.setItem('ppt_md_studio_demo_data', JSON.stringify(data));
  }

  async function demoGet(action, params) {
    const data = loadDemoData();
    await new Promise(r => setTimeout(r, 100));
    
    switch (action.toLowerCase()) {
      case 'getstyles':
        return data.styles.filter(s => String(s.is_active).toUpperCase() !== 'FALSE');
      
      case 'getstyledetail': {
        const style = data.styles.find(s => s.style_id === params.style_id);
        if (!style) throw new Error('Style not found');
        const mds = data.md_templates.filter(m => m.style_id === params.style_id && String(m.is_active).toUpperCase() !== 'FALSE');
        const grouped = {};
        mds.forEach(m => {
          if (!grouped[m.platform]) grouped[m.platform] = {};
          grouped[m.platform][m.category] = m;
        });
        return { ...style, md_templates: grouped, md_count: mds.length };
      }
      
      case 'getmdtemplates':
        return data.md_templates.filter(m => {
          if (String(m.is_active).toUpperCase() === 'FALSE') return false;
          if (params.style_id && m.style_id !== params.style_id) return false;
          if (params.platform && m.platform !== params.platform) return false;
          if (params.category && m.category !== params.category) return false;
          return true;
        });
      
      case 'getcategories':
        return data.categories;
      
      case 'getall':
        return {
          styles: data.styles.filter(s => String(s.is_active).toUpperCase() !== 'FALSE'),
          md_templates: data.md_templates.filter(m => String(m.is_active).toUpperCase() !== 'FALSE'),
          categories: data.categories
        };
      
      case 'health':
        return { mode: 'demo', timestamp: new Date().toISOString() };
      
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  async function demoPost(action, payload) {
    const data = loadDemoData();
    await new Promise(r => setTimeout(r, 200));
    const today = new Date().toISOString().split('T')[0];
    
    switch (action.toLowerCase()) {
      case 'addstyle': {
        if (data.styles.find(s => s.style_id === payload.style.style_id)) {
          throw new Error('이미 존재하는 style_id입니다');
        }
        data.styles.push({
          ...payload.style,
          is_active: 'TRUE',
          created_at: today,
          updated_at: today
        });
        saveDemoData(data);
        return { style_id: payload.style.style_id, message: 'Style added' };
      }
      
      case 'updatestyle': {
        const idx = data.styles.findIndex(s => s.style_id === payload.style_id);
        if (idx < 0) throw new Error('Style not found');
        data.styles[idx] = { ...data.styles[idx], ...payload.updates, updated_at: today };
        saveDemoData(data);
        return { style_id: payload.style_id, message: 'Style updated' };
      }
      
      case 'deletestyle': {
        const idx = data.styles.findIndex(s => s.style_id === payload.style_id);
        if (idx < 0) throw new Error('Style not found');
        data.styles[idx].is_active = 'FALSE';
        saveDemoData(data);
        return { style_id: payload.style_id, message: 'Deleted' };
      }
      
      case 'addmd': {
        const maxId = data.md_templates.reduce((m, t) => {
          const n = parseInt(String(t.md_id).replace(/[^\d]/g, ''));
          return isNaN(n) ? m : Math.max(m, n);
        }, 0);
        const md_id = payload.md.md_id || ('md' + String(maxId + 1).padStart(3, '0'));
        data.md_templates.push({
          ...payload.md,
          md_id,
          is_active: 'TRUE',
          version: payload.md.version || '1.0',
          created_at: today,
          updated_at: today
        });
        saveDemoData(data);
        return { md_id, message: 'MD added' };
      }
      
      case 'updatemd': {
        const idx = data.md_templates.findIndex(m => m.md_id === payload.md_id);
        if (idx < 0) throw new Error('MD not found');
        data.md_templates[idx] = { ...data.md_templates[idx], ...payload.updates, updated_at: today };
        saveDemoData(data);
        return { md_id: payload.md_id, message: 'MD updated' };
      }
      
      case 'deletemd': {
        const idx = data.md_templates.findIndex(m => m.md_id === payload.md_id);
        if (idx < 0) throw new Error('MD not found');
        data.md_templates[idx].is_active = 'FALSE';
        saveDemoData(data);
        return { md_id: payload.md_id, message: 'Deleted' };
      }
      
      case 'addbulkfromclaude': {
        const { style, md_templates } = payload.payload;
        const existingStyle = data.styles.find(s => s.style_id === style.style_id);
        if (existingStyle) {
          Object.assign(existingStyle, style, { updated_at: today });
        } else {
          data.styles.push({ ...style, is_active: 'TRUE', created_at: today, updated_at: today });
        }
        const added = [];
        Object.keys(md_templates || {}).forEach(platform => {
          Object.keys(md_templates[platform]).forEach(category => {
            const maxId = data.md_templates.reduce((m, t) => {
              const n = parseInt(String(t.md_id).replace(/[^\d]/g, ''));
              return isNaN(n) ? m : Math.max(m, n);
            }, 0);
            const md_id = 'md' + String(maxId + 1).padStart(3, '0');
            data.md_templates.push({
              md_id, style_id: style.style_id, platform, category,
              md_content: md_templates[platform][category],
              description: `${platform}/${category}`,
              version: '1.0', is_active: 'TRUE', created_at: today, updated_at: today
            });
            added.push(md_id);
          });
        });
        saveDemoData(data);
        return { style_id: style.style_id, md_added: added };
      }
      
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  // ===== 설정 ===== 
  function configure(url, token) {
    apiUrl = url;
    apiToken = token;
    isDemoMode = !url;
    if (url) {
      localStorage.setItem(STORAGE_KEYS.API_URL, url);
      localStorage.setItem(STORAGE_KEYS.API_TOKEN, token);
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'false');
    } else {
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'true');
    }
  }

  function clearConfig() {
    localStorage.removeItem(STORAGE_KEYS.API_URL);
    localStorage.removeItem(STORAGE_KEYS.API_TOKEN);
    localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'true');
    apiUrl = '';
    apiToken = '';
    isDemoMode = true;
  }

  function resetDemoData() {
    localStorage.removeItem('ppt_md_studio_demo_data');
  }

  function getStatus() {
    return {
      mode: isDemoMode ? 'demo' : 'connected',
      apiUrl: apiUrl ? apiUrl.replace(/(.{30}).+/, '$1...') : null,
      hasToken: !!apiToken
    };
  }

  // ===== Public API =====
  return {
    // Read
    getStyles: () => get('getStyles'),
    getStyleDetail: (style_id) => get('getStyleDetail', { style_id }),
    getMDTemplates: (filter = {}) => get('getMDTemplates', filter),
    getCategories: () => get('getCategories'),
    getAll: () => get('getAll'),
    health: () => get('health'),
    
    // Write
    addStyle: (style) => post('addStyle', { style }),
    updateStyle: (style_id, updates) => post('updateStyle', { style_id, updates }),
    deleteStyle: (style_id) => post('deleteStyle', { style_id }),
    addMD: (md) => post('addMD', { md }),
    updateMD: (md_id, updates) => post('updateMD', { md_id, updates }),
    deleteMD: (md_id) => post('deleteMD', { md_id }),
    addBulkFromClaude: (payload) => post('addBulkFromClaude', { payload }),
    
    // Config
    configure,
    clearConfig,
    resetDemoData,
    getStatus,
    isDemoMode: () => isDemoMode,
    
    STORAGE_KEYS
  };
})();
