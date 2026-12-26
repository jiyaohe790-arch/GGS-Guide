const { CATEGORY_TABS, enrichTask } = require('../../utils/util');

Page({
  data: {
    categoryTabs: CATEGORY_TABS,
    activeCategory: '全部',
    keyword: '',
    onlyOpen: false,
    tasks: [],
    filteredTasks: [],
    topNotices: [],
    loading: true
  },

  onLoad() {
    this.loadNotices();
  },

  onShow() {
    this.loadTasks();
  },

  onPullDownRefresh() {
    Promise.all([this.loadTasks(), this.loadNotices()]).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadNotices() {
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection('notices')
        .orderBy('publishDate', 'desc')
        .limit(5)
        .get();
      let list = res.data || [];
      if (list.length === 0) {
        const fnRes = await wx.cloud.callFunction({
          name: 'taskAction',
          data: { action: 'listNotices' }
        });
        list = (fnRes.result && fnRes.result.data) || [];
      }
      this.setData({ topNotices: list.slice(0, 5) });
    } catch (err) {
      console.warn('[Home] 读取公告失败:', err);
    }
  },

  async loadTasks() {
    this.setData({ loading: true });
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection('tasks')
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();

      let rawList = res.data || [];
      const fnRes = await wx.cloud.callFunction({
        name: 'taskAction',
        data: { action: 'listTasks' }
      });
      if (fnRes.result && fnRes.result.success && fnRes.result.data.length >= rawList.length) {
        rawList = fnRes.result.data;
      }

      console.log('[Home] 云数据库 tasks 查询成功，条数:', rawList.length);
      const list = rawList.map(enrichTask);
      this.setData({ tasks: list, loading: false }, () => {
        this.applyFilters();
      });
    } catch (err) {
      console.error('[Home] 读取任务列表失败:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '读取任务失败，请检查云环境', icon: 'none' });
    }
  },

  applyFilters() {
    const { tasks, activeCategory, keyword, onlyOpen } = this.data;
    const kw = keyword.trim().toLowerCase();

    const filtered = tasks.filter((item) => {
      if (activeCategory !== '全部' && item.category !== activeCategory) {
        return false;
      }
      if (onlyOpen && item.status !== 'open') {
        return false;
      }
      if (kw) {
        const text = `${item.title} ${item.pickupLocation} ${item.deliveryLocation} ${item.description}`.toLowerCase();
        return text.includes(kw);
      }
      return true;
    });

    this.setData({ filteredTasks: filtered });
  },

  onSelectCategory(e) {
    const { category } = e.currentTarget.dataset;
    this.setData({ activeCategory: category }, () => this.applyFilters());
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value }, () => this.applyFilters());
  },

  onClearSearch() {
    this.setData({ keyword: '' }, () => this.applyFilters());
  },

  onToggleOnlyOpen() {
    this.setData({ onlyOpen: !this.data.onlyOpen }, () => this.applyFilters());
  },

  onOpenDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  async onSeedDemoData() {
    wx.showLoading({ title: '初始化数据中...' });
    try {
      const res = await wx.cloud.callFunction({
        name: 'taskAction',
        data: { action: 'seedDemoData' }
      });
      wx.hideLoading();
      if (res.result && res.result.success) {
        wx.showToast({ title: '校园数据加载成功', icon: 'success' });
        this.loadNotices();
        this.loadTasks();
      } else {
        wx.showToast({ title: (res.result && res.result.message) || '初始化失败', icon: 'none' });
      }
    } catch (err) {
      wx.hideLoading();
      console.error('[Home] 初始化示例数据失败:', err);
      wx.showToast({ title: '请先部署 taskAction 云函数', icon: 'none' });
    }
  }
});
