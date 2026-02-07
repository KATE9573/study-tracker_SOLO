class StudyTracker {
    constructor() {
        this.timerInterval = null;
        this.elapsedSeconds = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.startTime = null;
        this.records = [];
        this.user = null;
        this.isAdmin = false;

        this.initializeElements();
        this.bindEvents();
        this.checkAuthState();
        this.updateCurrentDate();
        this.handleShareLink();
    }

    // 处理分享链接
    handleShareLink() {
        const urlParams = new URLSearchParams(window.location.search);
        const shareId = urlParams.get('share');
        
        if (shareId) {
            try {
                const shareDataStr = localStorage.getItem('studyShare_' + shareId);
                if (shareDataStr) {
                    const shareData = JSON.parse(shareDataStr);
                    const expiryDate = new Date(shareData.expiry);
                    
                    // 检查是否过期
                    if (expiryDate > new Date()) {
                        this.records = shareData.records || [];
                        this.renderTodayChart();
                        this.renderWeeklyChart();
                        this.updateStatistics();
                        this.updateGoalProgress();
                        this.showMessage('已加载分享数据', 'success');
                    } else {
                        this.showMessage('分享链接已过期', 'error');
                    }
                } else {
                    this.showMessage('分享数据不存在', 'error');
                }
            } catch (error) {
                console.error('Error handling share link:', error);
                this.showMessage('处理分享链接失败', 'error');
            }
        }
    }

    // 检查用户认证状态
    checkAuthState() {
        if (window.auth) {
            window.auth.onAuthStateChanged((user) => {
                if (user) {
                    this.user = user;
                    this.checkAdminStatus();
                    this.loadRecords();
                    this.renderTodayChart();
                    this.renderWeeklyChart();
                    this.updateStatistics();
                    this.updateGoalProgress();
                    this.updateUserInfo();
                } else {
                    this.user = null;
                    this.isAdmin = false;
                    this.records = this.loadRecordsFromLocalStorage();
                    this.renderTodayChart();
                    this.renderWeeklyChart();
                    this.updateStatistics();
                    this.updateGoalProgress();
                    this.updateUserInfo();
                }
            });
        } else {
            // 如果Firebase未初始化，使用localStorage
            this.records = this.loadRecordsFromLocalStorage();
            this.renderTodayChart();
            this.renderWeeklyChart();
            this.updateStatistics();
            this.updateGoalProgress();
        }
    }

    // 更新用户信息显示
    updateUserInfo() {
        if (this.user) {
            // 显示用户信息，隐藏登录/注册按钮
            if (this.userInfo) {
                this.userInfo.style.display = 'flex';
            }
            if (this.authForms) {
                this.authForms.style.display = 'none';
            }
            if (this.userEmail) {
                this.userEmail.textContent = this.user.email;
            }
            if (this.adminBtn) {
                this.adminBtn.style.display = this.isAdmin ? 'block' : 'none';
            }
        } else {
            // 显示登录/注册按钮，隐藏用户信息
            if (this.userInfo) {
                this.userInfo.style.display = 'none';
            }
            if (this.authForms) {
                this.authForms.style.display = 'flex';
            }
            if (this.adminBtn) {
                this.adminBtn.style.display = 'none';
            }
        }
    }

    // 检查用户是否为管理员
    checkAdminStatus() {
        if (this.user) {
            window.db.collection('admins').doc(this.user.uid).get()
                .then((doc) => {
                    this.isAdmin = doc.exists;
                    this.updateUserInfo();
                })
                .catch((error) => {
                    console.error('Error checking admin status:', error);
                    this.isAdmin = false;
                    this.updateUserInfo();
                });
        }
    }

    // 从localStorage加载记录（兼容模式）
    loadRecordsFromLocalStorage() {
        try {
            const saved = localStorage.getItem('studyRecords');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.log('localStorage不可用，使用内存存储');
            return [];
        }
    }

    initializeElements() {
        this.timerDisplay = document.getElementById('timerDisplay');
        this.timerStatus = document.getElementById('timerStatus');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.autoCategory = document.getElementById('autoCategory');
        this.autoCategoryContainer = document.getElementById('autoCategoryContainer');
        this.addCategoryBtn = document.getElementById('addCategoryBtn');
        this.manualDate = document.getElementById('manualDate');
        this.manualCategory = document.getElementById('manualCategory');
        this.manualCategoryContainer = document.getElementById('manualCategoryContainer');
        this.manualHours = document.getElementById('manualHours');
        this.manualMinutes = document.getElementById('manualMinutes');
        this.manualSeconds = document.getElementById('manualSeconds');
        this.addManualBtn = document.getElementById('addManualBtn');
        this.todayChart = document.getElementById('todayChart');
        this.todayTotal = document.getElementById('todayTotal');
        this.weekTotal = document.getElementById('weekTotal');
        this.totalAllTime = document.getElementById('totalAllTime');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        this.currentDateEl = document.getElementById('currentDate');
        this.goalCategory = document.getElementById('goalCategory');
        this.goalCategoryContainer = document.getElementById('goalCategoryContainer');
        this.dailyGoal = document.getElementById('dailyGoal');
        this.weeklyGoal = document.getElementById('weeklyGoal');
        this.saveGoalsBtn = document.getElementById('saveGoalsBtn');
        this.addGoalBtn = document.getElementById('addGoalBtn');
        this.goalsContainer = document.getElementById('goalsContainer');
        this.categoryGoalProgress = document.getElementById('categoryGoalProgress');
        this.tabBtns = document.querySelectorAll('.tab-btn');
        this.chartTabs = document.querySelectorAll('.chart-tab');
        this.weeklyChart = document.getElementById('weeklyChart');
        this.categoryChart = document.getElementById('categoryChart');
        this.analysisResult = document.getElementById('analysisResult');
        this.exportDataBtn = document.getElementById('exportDataBtn');
        this.importDataBtn = document.getElementById('importDataBtn');
        this.importFile = document.getElementById('importFile');
        this.offlineMode = document.getElementById('offlineMode');
        
        // 用户认证元素
        this.loginBtn = document.getElementById('loginBtn');
        this.registerBtn = document.getElementById('registerBtn');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.adminBtn = document.getElementById('adminBtn');
        this.userInfo = document.getElementById('userInfo');
        this.userEmail = document.getElementById('userEmail');
        this.authForms = document.querySelector('.auth-forms');
        
        // 模态框元素
        this.loginModal = document.getElementById('loginModal');
        this.registerModal = document.getElementById('registerModal');
        this.adminModal = document.getElementById('adminModal');
        this.shareModal = document.getElementById('shareModal');
        
        // 模态框按钮
        this.closeLoginModal = document.getElementById('closeLoginModal');
        this.closeRegisterModal = document.getElementById('closeRegisterModal');
        this.closeAdminModal = document.getElementById('closeAdminModal');
        this.closeShareModal = document.getElementById('closeShareModal');
        
        // 登录表单
        this.loginEmail = document.getElementById('loginEmail');
        this.loginPassword = document.getElementById('loginPassword');
        this.submitLoginBtn = document.getElementById('submitLoginBtn');
        
        // 注册表单
        this.registerEmail = document.getElementById('registerEmail');
        this.registerPassword = document.getElementById('registerPassword');
        this.submitRegisterBtn = document.getElementById('submitRegisterBtn');
        
        // 后台管理
        this.userList = document.getElementById('userList');
        
        // 分享链接
        this.shareLink = document.getElementById('shareLink');
        this.shareExpiry = document.getElementById('shareExpiry');
        this.generateShareLinkBtn = document.getElementById('generateShareLinkBtn');
        this.copyShareLinkBtn = document.getElementById('copyShareLinkBtn');
        
        // 添加分享按钮到设置部分
        this.addShareButton();

        const today = new Date();
        this.manualDate.valueAsDate = today;
        this.manualDate.max = today.toISOString().split('T')[0];

        this.loadGoals();
        this.loadCategories();
        this.updateCategorySelects();
        this.updateGoalProgress();
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startTimer());
        this.pauseBtn.addEventListener('click', () => this.pauseTimer());
        this.stopBtn.addEventListener('click', () => this.stopTimer());
        this.addManualBtn.addEventListener('click', () => this.addManualRecord());
        this.clearAllBtn.addEventListener('click', () => this.clearAllRecords());
        this.saveGoalsBtn.addEventListener('click', () => this.saveGoals());
        this.exportDataBtn.addEventListener('click', () => this.exportData());
        this.importDataBtn.addEventListener('click', () => this.importData());
        this.importFile.addEventListener('change', (e) => this.handleFileImport(e));
        this.offlineMode.addEventListener('change', (e) => this.toggleOfflineMode(e));
        this.addCategoryBtn.addEventListener('click', () => this.addCategory());

        this.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });

        // 绑定分类选择器事件
        this.bindCategorySelectEvents();

        // 绑定添加目标按钮事件
        this.addGoalBtn.addEventListener('click', () => this.addGoal());
        
        // 绑定用户认证事件
        console.log('Binding auth events...');
        if (this.loginBtn) {
            console.log('Login button found, binding click event');
            this.loginBtn.addEventListener('click', () => {
                console.log('Login button clicked, opening modal');
                this.openLoginModal();
            });
        } else {
            console.error('Login button not found');
        }
        if (this.registerBtn) {
            console.log('Register button found, binding click event');
            this.registerBtn.addEventListener('click', () => this.openRegisterModal());
        } else {
            console.error('Register button not found');
        }
        if (this.logoutBtn) {
            console.log('Logout button found, binding click event');
            this.logoutBtn.addEventListener('click', () => this.logout());
        } else {
            console.error('Logout button not found');
        }
        if (this.adminBtn) {
            console.log('Admin button found, binding click event');
            this.adminBtn.addEventListener('click', () => this.openAdminModal());
        } else {
            console.error('Admin button not found');
        }
        
        // 绑定模态框关闭事件
        if (this.closeLoginModal) {
            this.closeLoginModal.addEventListener('click', () => this.closeLoginModalFunc());
        }
        if (this.closeRegisterModal) {
            this.closeRegisterModal.addEventListener('click', () => this.closeRegisterModalFunc());
        }
        if (this.closeAdminModal) {
            this.closeAdminModal.addEventListener('click', () => this.closeAdminModalFunc());
        }
        if (this.closeShareModal) {
            this.closeShareModal.addEventListener('click', () => this.closeShareModalFunc());
        }
        
        // 绑定登录/注册提交事件
        if (this.submitLoginBtn) {
            this.submitLoginBtn.addEventListener('click', () => this.login());
        }
        if (this.submitRegisterBtn) {
            this.submitRegisterBtn.addEventListener('click', () => this.register());
        }
        
        // 绑定分享链接事件
        if (this.generateShareLinkBtn) {
            this.generateShareLinkBtn.addEventListener('click', () => this.generateShareLink());
        }
        if (this.copyShareLinkBtn) {
            this.copyShareLinkBtn.addEventListener('click', () => this.copyShareLink());
        }
    }

    // 绑定分类选择器事件
    bindCategorySelectEvents() {
        // 绑定自动计时分类选择器事件
        this.bindCustomSelectEvents(this.autoCategoryContainer, this.autoCategory);
        // 绑定手动计时分类选择器事件
        this.bindCustomSelectEvents(this.manualCategoryContainer, this.manualCategory);
        // 绑定目标分类选择器事件
        this.bindCustomSelectEvents(this.goalCategoryContainer, this.goalCategory, () => this.loadGoals());
    }

    // 添加分享按钮到设置部分
    addShareButton() {
        const settingsContent = document.querySelector('.settings-content');
        if (settingsContent) {
            const shareGroup = document.createElement('div');
            shareGroup.className = 'setting-group';
            shareGroup.innerHTML = `
                <h3>分享</h3>
                <button class="btn btn-secondary" id="shareBtn">生成分享链接</button>
            `;
            settingsContent.appendChild(shareGroup);
            
            // 绑定分享按钮事件
            const shareBtn = document.getElementById('shareBtn');
            if (shareBtn) {
                shareBtn.addEventListener('click', () => this.openShareModal());
            }
        }
    }

    // 打开登录模态框
    openLoginModal() {
        console.log('Opening login modal...');
        if (this.loginModal) {
            console.log('Login modal found, setting display to flex');
            console.log('Current display style:', this.loginModal.style.display);
            this.loginModal.style.display = 'flex';
            console.log('New display style:', this.loginModal.style.display);
        } else {
            console.error('Login modal not found');
        }
    }

    // 关闭登录模态框
    closeLoginModalFunc() {
        if (this.loginModal) {
            this.loginModal.style.display = 'none';
        }
    }

    // 打开注册模态框
    openRegisterModal() {
        if (this.registerModal) {
            this.registerModal.style.display = 'flex';
        }
    }

    // 关闭注册模态框
    closeRegisterModalFunc() {
        if (this.registerModal) {
            this.registerModal.style.display = 'none';
        }
    }

    // 打开后台管理模态框
    openAdminModal() {
        if (this.adminModal) {
            this.adminModal.style.display = 'flex';
            this.loadUserList();
        }
    }

    // 关闭后台管理模态框
    closeAdminModalFunc() {
        if (this.adminModal) {
            this.adminModal.style.display = 'none';
        }
    }

    // 打开分享链接模态框
    openShareModal() {
        if (this.shareModal) {
            this.shareModal.style.display = 'flex';
        }
    }

    // 关闭分享链接模态框
    closeShareModalFunc() {
        if (this.shareModal) {
            this.shareModal.style.display = 'none';
        }
    }

    // 登录
    login() {
        const email = this.loginEmail.value;
        const password = this.loginPassword.value;
        
        if (!email || !password) {
            this.showMessage('请输入邮箱和密码', 'error');
            return;
        }
        
        window.auth.signInWithEmailAndPassword(email, password)
            .then((userCredential) => {
                this.user = userCredential.user;
                this.showMessage('登录成功', 'success');
                this.closeLoginModalFunc();
            })
            .catch((error) => {
                this.showMessage('登录失败: ' + error.message, 'error');
            });
    }

    // 注册
    register() {
        const email = this.registerEmail.value;
        const password = this.registerPassword.value;
        
        if (!email || !password) {
            this.showMessage('请输入邮箱和密码', 'error');
            return;
        }
        
        window.auth.createUserWithEmailAndPassword(email, password)
            .then((userCredential) => {
                this.user = userCredential.user;
                this.showMessage('注册成功', 'success');
                this.closeRegisterModalFunc();
            })
            .catch((error) => {
                this.showMessage('注册失败: ' + error.message, 'error');
            });
    }

    // 登出
    logout() {
        window.auth.signOut()
            .then(() => {
                this.user = null;
                this.isAdmin = false;
                this.records = [];
                this.showMessage('登出成功', 'success');
            })
            .catch((error) => {
                this.showMessage('登出失败: ' + error.message, 'error');
            });
    }

    // 加载用户列表
    loadUserList() {
        if (!this.isAdmin || !window.db) return;
        
        window.db.collection('users').get()
            .then((querySnapshot) => {
                let html = '';
                querySnapshot.forEach((doc) => {
                    html += `
                        <div class="user-item">
                            <div class="user-item-info">
                                <span class="user-item-email">${doc.id}</span>
                            </div>
                            <div class="user-item-actions">
                                <button class="btn btn-small" onclick="tracker.viewUserRecords('${doc.id}')">查看记录</button>
                            </div>
                        </div>
                    `;
                });
                if (this.userList) {
                    this.userList.innerHTML = html;
                }
            })
            .catch((error) => {
                console.error('Error loading user list:', error);
                this.showMessage('加载用户列表失败', 'error');
            });
    }

    // 查看用户记录
    viewUserRecords(userId) {
        if (!this.isAdmin || !window.db) return;
        
        window.db.collection('users').doc(userId).collection('records').doc('all-records').get()
            .then((doc) => {
                if (doc.exists) {
                    const userRecords = doc.data().records || [];
                    // 这里可以实现查看用户记录的逻辑
                    console.log('User records:', userRecords);
                    this.showMessage('已加载用户记录', 'success');
                } else {
                    this.showMessage('用户无记录', 'info');
                }
            })
            .catch((error) => {
                console.error('Error viewing user records:', error);
                this.showMessage('查看用户记录失败', 'error');
            });
    }

    // 生成分享链接
    generateShareLink() {
        const expiryDays = parseInt(this.shareExpiry.value) || 7;
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + expiryDays);
        
        // 生成分享ID
        const shareId = 'share_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        // 保存分享信息到localStorage
        try {
            const shareData = {
                records: this.records,
                expiry: expiryDate.toISOString(),
                createdAt: new Date().toISOString()
            };
            localStorage.setItem('studyShare_' + shareId, JSON.stringify(shareData));
            
            // 生成分享链接
            const shareLink = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
            if (this.shareLink) {
                this.shareLink.value = shareLink;
            }
            this.showMessage('分享链接生成成功', 'success');
        } catch (error) {
            console.error('Error generating share link:', error);
            this.showMessage('生成分享链接失败', 'error');
        }
    }

    // 复制分享链接
    copyShareLink() {
        if (this.shareLink) {
            this.shareLink.select();
            document.execCommand('copy');
            this.showMessage('链接已复制到剪贴板', 'success');
        }
    }

    bindCustomSelectEvents(container, hiddenInput, onChangeCallback) {
        const selectHeader = container.querySelector('.select-header');
        const selectOptions = container.querySelector('.select-options');
        const selectValue = container.querySelector('.select-value');
        
        // 创建一个portal容器用于挂载下拉菜单
        let portalContainer = null;

        // 点击下拉菜单头部切换选项显示/隐藏
        selectHeader.addEventListener('click', (e) => {
            e.stopPropagation();
            // 关闭其他下拉菜单
            document.querySelectorAll('.custom-select .select-options').forEach(options => {
                if (options !== selectOptions) {
                    options.style.display = 'none';
                }
            });
            
            // 关闭所有portal下拉菜单
            document.querySelectorAll('.portal-select-options').forEach(options => {
                options.remove();
            });
            
            if (selectOptions.style.display === 'block') {
                selectOptions.style.display = 'none';
                // 移除portal容器
                if (portalContainer) {
                    portalContainer.remove();
                    portalContainer = null;
                }
            } else {
                // 使用portal方式挂载到document.body
                const rect = selectHeader.getBoundingClientRect();
                
                // 创建portal容器
                portalContainer = document.createElement('div');
                portalContainer.className = 'portal-select-options';
                portalContainer.style.position = 'fixed';
                portalContainer.style.top = `${rect.bottom}px`;
                portalContainer.style.left = `${rect.left}px`;
                portalContainer.style.width = `${rect.width}px`;
                portalContainer.style.zIndex = '999999';
                portalContainer.style.display = 'block';
                
                // 复制下拉菜单内容
                portalContainer.innerHTML = selectOptions.innerHTML;
                
                // 添加到document.body
                document.body.appendChild(portalContainer);
                
                // 绑定portal下拉菜单的事件
                portalContainer.addEventListener('click', (e) => {
                    if (e.target.closest('.option-item')) {
                        const optionItem = e.target.closest('.option-item');
                        const value = optionItem.dataset.value;
                        const text = optionItem.querySelector('.option-text').textContent;

                        hiddenInput.value = value;
                        selectValue.textContent = text;
                        
                        // 移除portal容器
                        portalContainer.remove();
                        portalContainer = null;

                        if (onChangeCallback) {
                            onChangeCallback();
                        }
                    }
                });
            }
        });

        // 点击选项
        container.addEventListener('click', (e) => {
            if (e.target.closest('.option-item')) {
                const optionItem = e.target.closest('.option-item');
                const value = optionItem.dataset.value;
                const text = optionItem.querySelector('.option-text').textContent;

                hiddenInput.value = value;
                selectValue.textContent = text;
                selectOptions.style.display = 'none';

                if (onChangeCallback) {
                    onChangeCallback();
                }
            }
        });

        // 点击删除按钮
        container.addEventListener('click', (e) => {
            if (e.target.classList.contains('option-delete')) {
                e.stopPropagation();
                const optionItem = e.target.closest('.option-item');
                const value = optionItem.dataset.value;
                this.deleteCategory(value);
            }
        });

        // 点击页面其他地方关闭下拉菜单
        document.addEventListener('click', () => {
            selectOptions.style.display = 'none';
            // 移除portal容器
            if (portalContainer) {
                portalContainer.remove();
                portalContainer = null;
            }
            // 移除所有portal下拉菜单
            document.querySelectorAll('.portal-select-options').forEach(options => {
                options.remove();
            });
        });
        
        // 页面滚动时关闭下拉菜单
        window.addEventListener('scroll', () => {
            selectOptions.style.display = 'none';
            // 移除portal容器
            if (portalContainer) {
                portalContainer.remove();
                portalContainer = null;
            }
            // 移除所有portal下拉菜单
            document.querySelectorAll('.portal-select-options').forEach(options => {
                options.remove();
            });
        });
    }

    updateCurrentDate() {
        const now = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
        this.currentDateEl.textContent = now.toLocaleDateString('zh-CN', options);
    }

    startTimer() {
        if (this.isPaused) {
            this.resumeTimer();
            return;
        }

        this.isRunning = true;
        this.startTime = new Date();
        this.elapsedSeconds = 0;

        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            this.updateTimerDisplay();
        }, 1000);

        this.updateTimerStatus('计时中...');
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;
        this.stopBtn.disabled = false;
    }

    pauseTimer() {
        if (!this.isRunning) return;

        if (this.isPaused) {
            this.resumeTimer();
        } else {
            this.isPaused = true;
            clearInterval(this.timerInterval);
            this.updateTimerStatus('已暂停');
            this.pauseBtn.textContent = '继续';
        }
    }

    resumeTimer() {
        this.isPaused = false;
        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            this.updateTimerDisplay();
        }, 1000);
        this.updateTimerStatus('计时中...');
        this.pauseBtn.textContent = '暂停';
    }

    stopTimer() {
        if (!this.isRunning) return;

        clearInterval(this.timerInterval);
        this.isRunning = false;
        this.isPaused = false;

        const record = {
            id: Date.now(),
            date: new Date().toISOString().split('T')[0],
            duration: this.elapsedSeconds,
            type: 'auto',
            category: this.autoCategory.value,
            startTime: this.startTime.toISOString(),
            endTime: new Date().toISOString()
        };

        this.records.push(record);
        this.saveRecords();
        this.renderTodayChart();
        this.renderWeeklyChart();
        this.updateStatistics();
        this.updateGoalProgress();

        this.elapsedSeconds = 0;
        this.updateTimerDisplay();
        this.updateTimerStatus('未开始');
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.stopBtn.disabled = true;
        this.pauseBtn.textContent = '暂停';
    }

    updateTimerDisplay() {
        const hours = Math.floor(this.elapsedSeconds / 3600);
        const minutes = Math.floor((this.elapsedSeconds % 3600) / 60);
        const seconds = this.elapsedSeconds % 60;

        this.timerDisplay.textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    updateTimerStatus(status) {
        this.timerStatus.textContent = status;
    }

    addManualRecord() {
        const date = this.manualDate.value;
        const hours = parseInt(this.manualHours.value) || 0;
        const minutes = parseInt(this.manualMinutes.value) || 0;
        const seconds = parseInt(this.manualSeconds.value) || 0;

        const totalSeconds = hours * 3600 + minutes * 60 + seconds;

        if (totalSeconds === 0) {
            alert('请输入有效的时间');
            return;
        }

        const record = {
            id: Date.now(),
            date: date,
            duration: totalSeconds,
            type: 'manual',
            category: this.manualCategory.value,
            startTime: null,
            endTime: null
        };

        this.records.push(record);
        this.saveRecords();
        this.renderTodayChart();
        this.renderWeeklyChart();
        this.updateStatistics();
        this.updateGoalProgress();

        this.manualHours.value = 0;
        this.manualMinutes.value = 0;
        this.manualSeconds.value = 0;
    }

    formatDuration(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    formatTimeRange(startTime, endTime) {
        if (!startTime || !endTime) return '-';
        const start = new Date(startTime);
        const end = new Date(endTime);
        const startStr = start.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        const endStr = end.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        return `${startStr} - ${endStr}`;
    }

    renderTodayChart() {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = this.records.filter(r => r.date === today);

        if (todayRecords.length === 0) {
            this.todayChart.innerHTML = '<div class="empty-state">暂无记录</div>';
            return;
        }

        const autoRecords = todayRecords.filter(r => r.type === 'auto');
        const manualRecords = todayRecords.filter(r => r.type === 'manual');

        const autoDuration = autoRecords.reduce((sum, r) => sum + r.duration, 0);
        const manualDuration = manualRecords.reduce((sum, r) => sum + r.duration, 0);
        const totalDuration = autoDuration + manualDuration;

        const maxDuration = totalDuration > 0 ? totalDuration : 1;
        const autoPercentage = (autoDuration / maxDuration) * 100;
        const manualPercentage = (manualDuration / maxDuration) * 100;

        let html = `
            <div class="chart-container">
                <div class="chart-header">
                    <span>今日努力时长分布</span>
                    <span class="total-duration">总计: ${this.formatDuration(totalDuration)}</span>
                </div>
                <div class="chart-bars">
                    <div class="chart-item">
                        <div class="chart-label">
                            <span>自动计时</span>
                            <span>${this.formatDuration(autoDuration)}</span>
                        </div>
                        <div class="chart-bar-container">
                            <div class="chart-bar auto" style="width: ${autoPercentage}%;">
                                <span>${Math.round(autoPercentage)}%</span>
                            </div>
                        </div>
                    </div>
                    <div class="chart-item">
                        <div class="chart-label">
                            <span>手动计时</span>
                            <span>${this.formatDuration(manualDuration)}</span>
                        </div>
                        <div class="chart-bar-container">
                            <div class="chart-bar manual" style="width: ${manualPercentage}%;">
                                <span>${Math.round(manualPercentage)}%</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.todayChart.innerHTML = html;
    }

    saveGoals() {
        const category = this.goalCategory.value;
        const dailyGoal = parseFloat(this.dailyGoal.value) || 0;
        const weeklyGoal = parseFloat(this.weeklyGoal.value) || 0;
        
        this.saveGoal(category, dailyGoal, weeklyGoal);
    }

    loadGoals() {
        try {
            const saved = localStorage.getItem('studyGoals');
            if (saved) {
                const goals = JSON.parse(saved);
                const category = this.goalCategory.value;
                if (goals[category]) {
                    this.dailyGoal.value = goals[category].daily || '';
                    this.weeklyGoal.value = goals[category].weekly || '';
                } else {
                    this.dailyGoal.value = '';
                    this.weeklyGoal.value = '';
                }
            }
        } catch (error) {
            console.error('加载目标失败:', error);
        }
    }

    updateGoalProgress() {
        try {
            const saved = localStorage.getItem('studyGoals');
            if (!saved) {
                this.categoryGoalProgress.innerHTML = '<div class="empty-state">暂无目标设置</div>';
                return;
            }

            const goals = JSON.parse(saved);
            const today = new Date().toISOString().split('T')[0];
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);

            let html = '';

            Object.keys(this.categories).forEach(categoryKey => {
                const categoryName = this.categories[categoryKey];
                const categoryGoals = goals[categoryKey];

                if (!categoryGoals || (categoryGoals.daily === 0 && categoryGoals.weekly === 0)) {
                    return;
                }

                const todayRecords = this.records.filter(r => r.date === today && r.category === categoryKey);
                const todaySeconds = todayRecords.reduce((sum, r) => sum + r.duration, 0);

                const weekRecords = this.records.filter(record => {
                    const recordDate = new Date(record.date);
                    return recordDate >= weekAgo && record.category === categoryKey;
                });
                const weekSeconds = weekRecords.reduce((sum, r) => sum + r.duration, 0);

                const dailyGoalSeconds = (categoryGoals.daily || 0) * 3600;
                const weeklyGoalSeconds = (categoryGoals.weekly || 0) * 3600;

                const dailyProgress = dailyGoalSeconds > 0 ? Math.min((todaySeconds / dailyGoalSeconds) * 100, 100) : 0;
                const weeklyProgress = weeklyGoalSeconds > 0 ? Math.min((weekSeconds / weeklyGoalSeconds) * 100, 100) : 0;

                html += `
                    <div class="category-progress-item">
                        <div class="category-progress-header">
                            <span class="category-name">${categoryName}</span>
                        </div>
                        <div class="progress-item">
                            <div class="progress-header">
                                <span>今日目标</span>
                                <span>${this.formatDuration(todaySeconds)} / ${categoryGoals.daily}h (${Math.round(dailyProgress)}%)</span>
                            </div>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${dailyProgress}%"></div>
                            </div>
                        </div>
                        <div class="progress-item">
                            <div class="progress-header">
                                <span>本周目标</span>
                                <span>${this.formatDuration(weekSeconds)} / ${categoryGoals.weekly}h (${Math.round(weeklyProgress)}%)</span>
                            </div>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${weeklyProgress}%"></div>
                            </div>
                        </div>
                    </div>
                `;
            });

            if (html === '') {
                html = '<div class="empty-state">暂无目标设置</div>';
            }

            this.categoryGoalProgress.innerHTML = html;
        } catch (error) {
            console.error('更新目标进度失败:', error);
        }
    }

    switchTab(tabName) {
        this.tabBtns.forEach(btn => btn.classList.remove('active'));
        this.chartTabs.forEach(tab => tab.classList.remove('active'));

        document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
        
        // 根据tabName获取正确的元素ID
        let tabElementId;
        if (tabName === 'analysis') {
            tabElementId = 'analysisResult';
        } else {
            tabElementId = `${tabName}Chart`;
        }
        
        document.getElementById(tabElementId).classList.add('active');

        if (tabName === 'weekly') {
            this.renderWeeklyChart();
        } else if (tabName === 'category') {
            this.renderCategoryChart();
        } else if (tabName === 'analysis') {
            this.renderAnalysis();
        }
    }

    renderWeeklyChart() {
        const weekDays = [];
        const weekData = [];

        // 获取当前日期
        const today = new Date();
        // 计算本周一的日期
        const monday = new Date(today);
        const dayOfWeek = today.getDay();
        // 调整到周一开始（周日为0，所以需要特殊处理）
        const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        monday.setDate(today.getDate() - diff);

        // 生成从周一到周日的日期数组
        for (let i = 0; i < 7; i++) {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            const dayName = date.toLocaleDateString('zh-CN', { weekday: 'short' });
            
            weekDays.push(dayName);
            
            const dayRecords = this.records.filter(r => r.date === dateStr);
            const daySeconds = dayRecords.reduce((sum, r) => sum + r.duration, 0);
            weekData.push(daySeconds);
        }

        // 计算本周每天的小时数
        const weekHours = weekData.map(seconds => seconds / 3600);
        
        // 计算本周最大小时数，确保有足够的高度范围
        const maxHours = Math.max(...weekHours, 1); // 至少1小时的高度作为基准

        // 图表最大高度（百分比）
        const maxChartHeight = 90; // 留一些空间给标签

        let html = `
            <div class="weekly-chart-container">
                <div class="chart-title">本周努力趋势</div>
                <div class="weekly-bars">
        `;

        weekHours.forEach((hours, index) => {
            // 计算高度百分比，与累计时长呈正比
            const height = maxHours > 0 ? (hours / maxHours) * maxChartHeight : 0;
            // 确保0小时时有最小高度
            const finalHeight = Math.max(height, 1); // 最小1%高度
            const displayHours = hours.toFixed(1);
            
            html += `
                <div class="weekly-bar-item">
                    <div class="weekly-bar" style="height: ${finalHeight}%;">
                        <span class="bar-value">${displayHours}h</span>
                    </div>
                    <div class="bar-label">${weekDays[index]}</div>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;

        this.weeklyChart.innerHTML = html;
    }

    renderCategoryChart() {
        // 初始化所有分类的数据
        const categoryData = {};
        Object.keys(this.categories).forEach(category => {
            categoryData[category] = 0;
        });
        
        // 累加已有记录的时长
        this.records.forEach(record => {
            const category = record.category || 'general';
            categoryData[category] = (categoryData[category] || 0) + record.duration;
        });

        const totalSeconds = Object.values(categoryData).reduce((sum, seconds) => sum + seconds, 0);

        if (totalSeconds === 0) {
            this.categoryChart.innerHTML = '<div class="empty-state">暂无数据</div>';
            return;
        }

        // 颜色数组
        const colors = [
            '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b',
            '#ef4444', '#06b6d4', '#84cc16', '#f97316', '#a855f7'
        ];

        let html = `
            <div class="category-chart-container">
                <div class="chart-title">努力时长分类占比</div>
                <div class="pie-chart-container">
                    <div class="pie-chart" style="position: relative; width: 300px; height: 300px; margin: 0 auto;">
        `;

        let currentAngle = 0;
        const radius = 120;
        const centerX = 150;
        const centerY = 150;

        Object.entries(this.categories).forEach(([category, categoryName], index) => {
            const seconds = categoryData[category] || 0;
            const percentage = totalSeconds > 0 ? (seconds / totalSeconds) * 100 : 0;
            const hours = (seconds / 3600).toFixed(1);
            
            if (percentage > 0) {
                const sliceAngle = (percentage / 100) * 360;
                const endAngle = currentAngle + sliceAngle;
                
                // 计算SVG路径
                const startX = centerX + radius * Math.cos((currentAngle - 90) * Math.PI / 180);
                const startY = centerY + radius * Math.sin((currentAngle - 90) * Math.PI / 180);
                const endX = centerX + radius * Math.cos((endAngle - 90) * Math.PI / 180);
                const endY = centerY + radius * Math.sin((endAngle - 90) * Math.PI / 180);
                
                const largeArcFlag = sliceAngle > 180 ? 1 : 0;
                
                const pathData = `M ${centerX} ${centerY} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY} Z`;
                const color = colors[index % colors.length];
                
                html += `
                    <svg width="300" height="300" style="position: absolute; top: 0; left: 0;">
                        <path d="${pathData}" fill="${color}" opacity="0.8"/>
                    </svg>
                `;
                
                currentAngle = endAngle;
            }
        });

        // 添加中心圆
        html += `
                    <svg width="300" height="300" style="position: absolute; top: 0; left: 0;">
                        <circle cx="150" cy="150" r="60" fill="white"/>
                        <text x="150" y="145" text-anchor="middle" font-size="14" fill="#333">总计</text>
                        <text x="150" y="165" text-anchor="middle" font-size="18" font-weight="bold" fill="#3b82f6">${(totalSeconds / 3600).toFixed(1)}h</text>
                    </svg>
        `;

        html += `
                    </div>
                    <div class="pie-legend">
        `;

        Object.entries(this.categories).forEach(([category, categoryName], index) => {
            const seconds = categoryData[category] || 0;
            const percentage = totalSeconds > 0 ? (seconds / totalSeconds) * 100 : 0;
            const hours = (seconds / 3600).toFixed(1);
            
            if (percentage > 0) {
                const color = colors[index % colors.length];
                
                html += `
                    <div class="legend-item">
                        <span class="legend-color" style="background-color: ${color};"></span>
                        <span class="legend-name">${categoryName}</span>
                        <span class="legend-value">${hours}h (${Math.round(percentage)}%)</span>
                    </div>
                `;
            }
        });

        html += `
                    </div>
                </div>
            </div>
        `;

        this.categoryChart.innerHTML = html;
    }

    renderAnalysis() {
        const totalRecords = this.records.length;
        const totalSeconds = this.records.reduce((sum, r) => sum + r.duration, 0);
        
        if (totalRecords === 0) {
            this.analysisResult.innerHTML = '<div class="empty-state">暂无分析结果</div>';
            return;
        }

        const weeklyRecords = this.records.filter(record => {
            const recordDate = new Date(record.date);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return recordDate >= weekAgo;
        });

        const weeklySeconds = weeklyRecords.reduce((sum, r) => sum + r.duration, 0);
        const avgDailySeconds = weeklySeconds / 7;

        const bestHour = this.getBestStudyHour();

        let html = `
            <div class="analysis-content">
                <div class="analysis-card">
                    <h4>努力概览</h4>
                    <p>累计努力 ${(totalSeconds / 3600).toFixed(1)} 小时，共 ${totalRecords} 条记录。</p>
                    <p>最近7天平均每天努力 ${(avgDailySeconds / 3600).toFixed(1)} 小时。</p>
                </div>
                <div class="analysis-card">
                    <h4>努力习惯</h4>
                    <p>最佳努力时段：${bestHour || '暂无数据'}</p>
                </div>
                <div class="analysis-card">
                    <h4>努力建议</h4>
                    <p>${this.getStudySuggestion()}</p>
                </div>
            </div>
        `;

        this.analysisResult.innerHTML = html;
    }

    getBestStudyHour() {
        const hourData = {};
        
        this.records.forEach(record => {
            if (record.type === 'auto' && record.startTime) {
                const hour = new Date(record.startTime).getHours();
                hourData[hour] = (hourData[hour] || 0) + 1;
            }
        });

        if (Object.keys(hourData).length === 0) return null;

        const bestHour = Object.entries(hourData).reduce((best, [hour, count]) => 
            count > best.count ? { hour, count } : best,
            { hour: null, count: 0 }
        );

        return `${bestHour.hour}:00-${bestHour.hour + 1}:00`;
    }

    getStudySuggestion() {
        const weeklySeconds = this.records.filter(record => {
            const recordDate = new Date(record.date);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return recordDate >= weekAgo;
        }).reduce((sum, r) => sum + r.duration, 0);

        const avgDaily = weeklySeconds / 7;

        if (avgDaily < 3600) {
            return '建议增加每天的努力时间，保持至少1小时的努力习惯。';
        } else if (avgDaily < 7200) {
            return '努力时间适中，建议保持并尝试增加努力的专注度。';
        } else {
            return '努力时间充足，建议注重努力效率和方法的优化。';
        }
    }

    exportData() {
        try {
            const exportData = {
                records: this.records,
                goals: JSON.parse(localStorage.getItem('studyGoals') || '{}'),
                categories: this.categories,
                exportDate: new Date().toISOString()
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `study-records-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showMessage('数据导出成功！', 'success');
        } catch (error) {
            console.error('导出数据失败:', error);
            this.showMessage('导出数据失败', 'error');
        }
    }

    importData() {
        this.importFile.click();
    }

    handleFileImport(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importData = JSON.parse(event.target.result);
                
                if (importData.records) {
                    this.records = importData.records;
                    this.saveRecords();
                }
                
                if (importData.goals) {
                    localStorage.setItem('studyGoals', JSON.stringify(importData.goals));
                    this.loadGoals();
                }
                
                if (importData.categories) {
                    this.categories = importData.categories;
                    this.saveCategories();
                    this.updateCategorySelects();
                }

                this.renderTodayChart();
                this.renderWeeklyChart();
                this.updateStatistics();
                this.updateGoalProgress();
                this.showMessage('数据导入成功！', 'success');
            } catch (error) {
                console.error('导入数据失败:', error);
                this.showMessage('导入数据失败，请检查文件格式', 'error');
            }
        };
        reader.readAsText(file);
        
        // 重置input，允许重复选择同一文件
        this.importFile.value = '';
    }

    toggleOfflineMode(e) {
        const isOffline = e.target.checked;
        try {
            localStorage.setItem('offlineMode', JSON.stringify(isOffline));
            this.showMessage(isOffline ? '离线模式已启用' : '离线模式已禁用', 'success');
        } catch (error) {
            console.error('切换离线模式失败:', error);
            this.showMessage('切换离线模式失败', 'error');
        }
    }

    showMessage(message, type = 'info') {
        const existingMessage = document.querySelector('.message-toast');
        if (existingMessage) {
            existingMessage.remove();
        }

        const toast = document.createElement('div');
        toast.className = `message-toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    loadCategories() {
        try {
            const saved = localStorage.getItem('studyCategories');
            if (saved) {
                this.categories = JSON.parse(saved);
            } else {
                this.categories = {
                    general: '通用',
                    math: '数学',
                    english: '英语',
                    programming: '编程',
                    other: '其他'
                };
                this.saveCategories();
            }
        } catch (error) {
            console.error('加载分类失败:', error);
            this.categories = {
                general: '通用',
                math: '数学',
                english: '英语',
                programming: '编程',
                other: '其他'
            };
        }
    }

    saveCategories() {
        try {
            localStorage.setItem('studyCategories', JSON.stringify(this.categories));
        } catch (error) {
            console.error('保存分类失败:', error);
        }
    }

    addCategory() {
        const categoryName = prompt('请输入新的分类名称:');
        if (!categoryName || categoryName.trim() === '') {
            return;
        }

        const categoryKey = categoryName.toLowerCase().replace(/\s+/g, '_');
        
        if (this.categories[categoryKey]) {
            this.showMessage('该分类已存在', 'error');
            return;
        }

        this.categories[categoryKey] = categoryName.trim();
        this.saveCategories();
        this.updateCategorySelects();
        this.updateGoalProgress();
        this.showMessage('分类添加成功！', 'success');
    }

    deleteCategory(categoryKey) {
        // 不允许删除默认分类
        if (categoryKey === 'general') {
            this.showMessage('默认分类不可删除', 'error');
            return;
        }

        if (confirm(`确定要删除分类 "${this.categories[categoryKey]}" 吗？`)) {
            // 删除分类
            delete this.categories[categoryKey];
            this.saveCategories();
            
            // 更新所有分类选择器
            this.updateCategorySelects();
            
            // 更新目标进度
            this.updateGoalProgress();
            
            this.showMessage('分类删除成功！', 'success');
        }
    }

    addGoal() {
        const goalId = Date.now();
        
        // 创建新的目标表单项
        const goalFormItem = document.createElement('div');
        goalFormItem.className = 'goal-form-item';
        goalFormItem.dataset.id = goalId;
        
        // 生成分类选择HTML
        let categoriesHtml = '<div class="option-grid">';
        Object.entries(this.categories).forEach(([key, value]) => {
            // 为不同分类添加不同图标
            let iconHtml = '';
            switch(key) {
                case 'general':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M2 17L12 22L22 17" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M2 12L12 17L22 12" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'math':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'english':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M21 4H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M16 10H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M16 14H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M10 18H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'programming':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 16L12 10L6 16" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                default:
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="10" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <line x1="12" y1="8" x2="12" y2="12" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <line x1="12" y1="16" x2="12.01" y2="16" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
            }
            
            categoriesHtml += `
                <div class="option-item" data-value="${key}">
                    ${iconHtml}
                    <span class="option-text">${value}</span>
                    <span class="option-delete">×</span>
                </div>
            `;
        });
        categoriesHtml += '</div>';
        
        // 设置表单HTML
        goalFormItem.innerHTML = `
            <div class="form-group">
                <label>选择分类</label>
                <div class="custom-select" data-category-container="${goalId}">
                    <div class="select-header">
                        <span class="select-value">通用</span>
                        <span class="select-arrow">▼</span>
                    </div>
                    <div class="select-options">
                        ${categoriesHtml}
                    </div>
                    <input type="hidden" data-category="${goalId}" value="general">
                </div>
            </div>
            <div class="form-group">
                <label>每日目标（小时）</label>
                <input type="number" data-daily-goal="${goalId}" min="0" max="24" step="0.5" placeholder="例如：2.5">
            </div>
            <div class="form-group">
                <label>每周目标（小时）</label>
                <input type="number" data-weekly-goal="${goalId}" min="0" max="168" step="1" placeholder="例如：15">
            </div>
            <div class="form-actions">
                <button class="btn btn-save" data-save-goal="${goalId}">保存目标</button>
                <button class="btn btn-delete" data-delete-goal="${goalId}">删除</button>
            </div>
        `;
        
        // 添加到容器
        this.goalsContainer.appendChild(goalFormItem);
        
        // 绑定事件
        this.bindGoalFormEvents(goalFormItem);
        
        this.showMessage('目标表单添加成功！', 'success');
    }

    bindGoalFormEvents(formItem) {
        const goalId = formItem.dataset.id;
        const categoryContainer = formItem.querySelector(`[data-category-container="${goalId}"]`);
        const categoryInput = formItem.querySelector(`[data-category="${goalId}"]`);
        const saveBtn = formItem.querySelector(`[data-save-goal="${goalId}"]`);
        const deleteBtn = formItem.querySelector(`[data-delete-goal="${goalId}"]`);
        
        // 绑定分类选择事件
        this.bindCustomSelectEvents(categoryContainer, categoryInput);
        
        // 绑定保存按钮事件
        saveBtn.addEventListener('click', () => {
            const dailyGoalInput = formItem.querySelector(`[data-daily-goal="${goalId}"]`);
            const weeklyGoalInput = formItem.querySelector(`[data-weekly-goal="${goalId}"]`);
            
            const category = categoryInput.value;
            const dailyGoal = parseFloat(dailyGoalInput.value) || 0;
            const weeklyGoal = parseFloat(weeklyGoalInput.value) || 0;
            
            this.saveGoal(category, dailyGoal, weeklyGoal);
        });
        
        // 绑定删除按钮事件
        deleteBtn.addEventListener('click', () => {
            if (confirm('确定要删除这个目标表单吗？')) {
                formItem.remove();
                this.showMessage('目标表单删除成功！', 'success');
            }
        });
    }

    saveGoal(category, dailyGoal, weeklyGoal) {
        try {
            const savedGoals = JSON.parse(localStorage.getItem('studyGoals') || '{}');
            
            savedGoals[category] = {
                daily: dailyGoal,
                weekly: weeklyGoal
            };
            
            localStorage.setItem('studyGoals', JSON.stringify(savedGoals));
            this.showMessage('目标保存成功！', 'success');
            this.updateGoalProgress();
        } catch (error) {
            console.error('保存目标失败:', error);
            this.showMessage('保存目标失败', 'error');
        }
    }

    updateCategorySelects() {
        this.updateCustomSelectOptions(this.autoCategoryContainer, this.autoCategory);
        this.updateCustomSelectOptions(this.manualCategoryContainer, this.manualCategory);
        this.updateCustomSelectOptions(this.goalCategoryContainer, this.goalCategory);
    }

    updateCustomSelectOptions(container, hiddenInput) {
        const selectOptions = container.querySelector('.select-options');
        const selectValue = container.querySelector('.select-value');
        
        selectOptions.innerHTML = '';
        
        // 创建网格容器
        const optionGrid = document.createElement('div');
        optionGrid.className = 'option-grid';
        selectOptions.appendChild(optionGrid);
        
        Object.entries(this.categories).forEach(([key, value]) => {
            const optionItem = document.createElement('div');
            optionItem.className = 'option-item';
            optionItem.dataset.value = key;
            
            // 为不同分类添加不同图标
            let iconHtml = '';
            switch(key) {
                case 'general':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M2 17L12 22L22 17" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M2 12L12 17L22 12" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'math':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'english':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M21 4H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M16 10H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M16 14H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M10 18H8" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                case 'programming':
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 16L12 10L6 16" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
                    break;
                default:
                    iconHtml = `<svg class="option-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="10" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <line x1="12" y1="8" x2="12" y2="12" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <line x1="12" y1="16" x2="12.01" y2="16" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>`;
            }
            
            optionItem.innerHTML = `
                ${iconHtml}
                <span class="option-text">${value}</span>
                <span class="option-delete">×</span>
            `;
            
            optionGrid.appendChild(optionItem);
        });
        
        // 确保当前选中值有效
        const currentValue = hiddenInput.value;
        if (!this.categories[currentValue]) {
            // 如果当前值无效，重置为第一个分类
            const firstKey = Object.keys(this.categories)[0];
            if (firstKey) {
                hiddenInput.value = firstKey;
                selectValue.textContent = this.categories[firstKey];
            }
        } else {
            // 更新显示值
            selectValue.textContent = this.categories[currentValue];
        }
    }

    groupRecordsByDate() {
        const grouped = {};
        this.records.forEach(record => {
            if (!grouped[record.date]) {
                grouped[record.date] = [];
            }
            grouped[record.date].push(record);
        });

        for (const date in grouped) {
            grouped[date].sort((a, b) => b.id - a.id);
        }

        return grouped;
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (dateStr === today.toISOString().split('T')[0]) {
            return '今天';
        } else if (dateStr === yesterday.toISOString().split('T')[0]) {
            return '昨天';
        } else {
            return date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' });
        }
    }

    updateStatistics() {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = this.records.filter(r => r.date === today);
        const todayTotal = todayRecords.reduce((sum, r) => sum + r.duration, 0);

        const weekRecords = this.getWeekRecords();
        const weekTotal = weekRecords.reduce((sum, r) => sum + r.duration, 0);

        const allTimeTotal = this.records.reduce((sum, r) => sum + r.duration, 0);

        this.todayTotal.textContent = this.formatDuration(todayTotal);
        this.weekTotal.textContent = this.formatDuration(weekTotal);
        this.totalAllTime.textContent = this.formatDuration(allTimeTotal);

        this.updateGoalProgress();
    }

    getWeekRecords() {
        const today = new Date();
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);

        return this.records.filter(record => {
            const recordDate = new Date(record.date);
            return recordDate >= weekAgo && recordDate <= today;
        });
    }

    deleteRecord(id) {
        if (confirm('确定要删除这条记录吗？')) {
            this.records = this.records.filter(r => r.id !== id);
            this.saveRecords();
            this.renderTodayChart();
            this.updateStatistics();
        }
    }

    clearAllRecords() {
        if (confirm('确定要清空所有记录吗？此操作不可恢复！')) {
            this.records = [];
            this.saveRecords();
            this.renderTodayChart();
            this.renderWeeklyChart();
            this.updateStatistics();
            this.updateGoalProgress();
            this.showMessage('所有记录已清空', 'success');
        }
    }

    // 保存记录
    saveRecords() {
        if (this.user && window.db) {
            // 使用Firestore保存记录
            return window.db.collection('users').doc(this.user.uid).collection('records')
                .doc('all-records')
                .set({ records: this.records, updatedAt: new Date() })
                .then(() => {
                    console.log('Records saved to Firestore');
                })
                .catch((error) => {
                    console.error('Error saving records:', error);
                    // 降级到localStorage
                    this.saveRecordsToLocalStorage();
                });
        } else {
            // 降级到localStorage
            this.saveRecordsToLocalStorage();
        }
    }

    // 保存记录到localStorage（降级方案）
    saveRecordsToLocalStorage() {
        try {
            localStorage.setItem('studyRecords', JSON.stringify(this.records));
        } catch (error) {
            console.log('localStorage不可用，数据将在会话结束后丢失');
        }
    }

    // 加载记录
    loadRecords() {
        if (this.user && window.db) {
            // 使用Firestore加载记录
            return window.db.collection('users').doc(this.user.uid).collection('records')
                .doc('all-records')
                .get()
                .then((doc) => {
                    if (doc.exists) {
                        this.records = doc.data().records || [];
                    } else {
                        this.records = [];
                    }
                    return this.records;
                })
                .catch((error) => {
                    console.error('Error loading records:', error);
                    // 降级到localStorage
                    this.records = this.loadRecordsFromLocalStorage();
                    return this.records;
                });
        } else {
            // 降级到localStorage
            this.records = this.loadRecordsFromLocalStorage();
            return this.records;
        }
    }
}

const tracker = new StudyTracker();