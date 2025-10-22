// 个人信息卡片生成器
class CardGenerator {
    constructor() {
        this.initializeElements();
        this.bindEvents();
        this.loadFromLocalStorage();
        this.updatePreview();
    }

    initializeElements() {
        // 表单元素
        this.avatarInput = document.getElementById('avatar');
        this.nameInput = document.getElementById('name');
        this.titleInput = document.getElementById('title');
        this.companyInput = document.getElementById('company');
        this.bioInput = document.getElementById('bio');
        this.phoneInput = document.getElementById('phone');
        this.emailInput = document.getElementById('email');
        this.websiteInput = document.getElementById('website');
        this.githubInput = document.getElementById('github');
        this.linkedinInput = document.getElementById('linkedin');

        // 样式控制
        this.cardStyleSelect = document.getElementById('cardStyle');
        this.primaryColorInput = document.getElementById('primaryColor');
        this.textColorInput = document.getElementById('textColor');

        // 预览元素
        this.cardPreview = document.getElementById('cardPreview');
        this.avatarPreview = document.getElementById('avatarPreview');
        this.namePreview = document.getElementById('namePreview');
        this.titlePreview = document.getElementById('titlePreview');
        this.companyPreview = document.getElementById('companyPreview');
        this.bioPreview = document.getElementById('bioPreview');
        this.phonePreview = document.getElementById('phonePreview');
        this.emailPreview = document.getElementById('emailPreview');
        this.websitePreview = document.getElementById('websitePreview');

        // 联系信息项
        this.phoneItem = document.getElementById('phoneItem');
        this.emailItem = document.getElementById('emailItem');
        this.websiteItem = document.getElementById('websiteItem');

        // 社交媒体链接
        this.githubLink = document.getElementById('githubLink');
        this.linkedinLink = document.getElementById('linkedinLink');

        // 按钮
        this.downloadBtn = document.getElementById('downloadBtn');
        this.resetBtn = document.getElementById('resetBtn');
    }

    bindEvents() {
        // 实时预览更新
        const inputs = [
            this.avatarInput, this.nameInput, this.titleInput, this.companyInput,
            this.bioInput, this.phoneInput, this.emailInput, this.websiteInput,
            this.githubInput, this.linkedinInput
        ];

        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updatePreview();
                this.saveToLocalStorage();
            });
        });

        // 样式更新
        this.cardStyleSelect.addEventListener('change', () => {
            this.updateCardStyle();
            this.saveToLocalStorage();
        });

        this.primaryColorInput.addEventListener('input', () => {
            this.updateColors();
            this.saveToLocalStorage();
        });

        this.textColorInput.addEventListener('input', () => {
            this.updateColors();
            this.saveToLocalStorage();
        });

        // 按钮事件
        this.downloadBtn.addEventListener('click', () => {
            this.downloadCard();
        });

        this.resetBtn.addEventListener('click', () => {
            this.resetForm();
        });

        // 图片加载错误处理
        this.avatarPreview.addEventListener('error', () => {
            this.avatarPreview.src = 'https://via.placeholder.com/120x120/4f46e5/ffffff?text=头像';
        });
    }

    updatePreview() {
        // 更新头像
        const avatarUrl = this.avatarInput.value.trim();
        this.avatarPreview.src = avatarUrl || 'https://via.placeholder.com/120x120/4f46e5/ffffff?text=头像';

        // 更新基本信息
        this.namePreview.textContent = this.nameInput.value.trim() || '您的姓名';
        this.titlePreview.textContent = this.titleInput.value.trim() || '您的职位';
        this.companyPreview.textContent = this.companyInput.value.trim() || '您的公司';
        this.bioPreview.textContent = this.bioInput.value.trim() || '在这里输入您的个人简介...';

        // 更新联系信息
        this.updateContactInfo();

        // 更新社交媒体链接
        this.updateSocialLinks();

        // 更新样式
        this.updateCardStyle();
        this.updateColors();
    }

    updateContactInfo() {
        const phone = this.phoneInput.value.trim();
        const email = this.emailInput.value.trim();
        const website = this.websiteInput.value.trim();

        // 电话
        if (phone) {
            this.phoneItem.style.display = 'flex';
            this.phonePreview.textContent = phone;
        } else {
            this.phoneItem.style.display = 'none';
        }

        // 邮箱
        if (email) {
            this.emailItem.style.display = 'flex';
            this.emailPreview.textContent = email;
        } else {
            this.emailItem.style.display = 'none';
        }

        // 网站
        if (website) {
            this.websiteItem.style.display = 'flex';
            this.websitePreview.textContent = website;
        } else {
            this.websiteItem.style.display = 'none';
        }
    }

    updateSocialLinks() {
        const github = this.githubInput.value.trim();
        const linkedin = this.linkedinInput.value.trim();

        // GitHub
        if (github) {
            this.githubLink.style.display = 'flex';
            this.githubLink.href = `https://github.com/${github}`;
        } else {
            this.githubLink.style.display = 'none';
        }

        // LinkedIn
        if (linkedin) {
            this.linkedinLink.style.display = 'flex';
            this.linkedinLink.href = `https://linkedin.com/in/${linkedin}`;
        } else {
            this.linkedinLink.style.display = 'none';
        }
    }

    updateCardStyle() {
        const style = this.cardStyleSelect.value;
        this.cardPreview.className = `card ${style}`;
    }

    updateColors() {
        const primaryColor = this.primaryColorInput.value;
        const textColor = this.textColorInput.value;

        // 设置CSS变量
        document.documentElement.style.setProperty('--primary-color', primaryColor);
        document.documentElement.style.setProperty('--text-color', textColor);

        // 计算主色调的浅色版本
        const primaryColorLight = this.lightenColor(primaryColor, 20);
        const primaryColorDark = this.darkenColor(primaryColor, 20);

        document.documentElement.style.setProperty('--primary-color-light', primaryColorLight);
        document.documentElement.style.setProperty('--primary-color-dark', primaryColorDark);
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    darkenColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return "#" + (0x1000000 + (R > 255 ? 255 : R < 0 ? 0 : R) * 0x10000 +
            (G > 255 ? 255 : G < 0 ? 0 : G) * 0x100 +
            (B > 255 ? 255 : B < 0 ? 0 : B)).toString(16).slice(1);
    }

    async downloadCard() {
        const button = this.downloadBtn;
        const originalText = button.innerHTML;

        try {
            // 显示加载状态
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 生成中...';
            button.classList.add('loading');
            button.disabled = true;

            // 使用html2canvas生成图片
            const canvas = await html2canvas(this.cardPreview, {
                backgroundColor: null,
                scale: 3, // 高分辨率
                useCORS: true,
                allowTaint: true,
                width: 400,
                height: this.cardPreview.offsetHeight,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0
            });

            // 转换为图片并下载
            const link = document.createElement('a');
            link.download = `个人简介卡片_${this.nameInput.value.trim() || '未命名'}.png`;
            link.href = canvas.toDataURL('image/png', 1.0);
            link.click();

            // 显示成功消息
            this.showNotification('卡片下载成功！', 'success');

        } catch (error) {
            console.error('下载失败:', error);
            this.showNotification('下载失败，请重试', 'error');
        } finally {
            // 恢复按钮状态
            button.innerHTML = originalText;
            button.classList.remove('loading');
            button.disabled = false;
        }
    }

    resetForm() {
        if (confirm('确定要重置所有内容吗？此操作不可撤销。')) {
            // 清空所有输入
            const inputs = [
                this.avatarInput, this.nameInput, this.titleInput, this.companyInput,
                this.bioInput, this.phoneInput, this.emailInput, this.websiteInput,
                this.githubInput, this.linkedinInput
            ];

            inputs.forEach(input => {
                input.value = '';
            });

            // 重置样式
            this.cardStyleSelect.value = 'modern';
            this.primaryColorInput.value = '#4f46e5';
            this.textColorInput.value = '#1f2937';

            // 清除本地存储
            localStorage.removeItem('cardData');

            // 更新预览
            this.updatePreview();

            this.showNotification('已重置所有内容', 'info');
        }
    }

    saveToLocalStorage() {
        const data = {
            avatar: this.avatarInput.value,
            name: this.nameInput.value,
            title: this.titleInput.value,
            company: this.companyInput.value,
            bio: this.bioInput.value,
            phone: this.phoneInput.value,
            email: this.emailInput.value,
            website: this.websiteInput.value,
            github: this.githubInput.value,
            linkedin: this.linkedinInput.value,
            cardStyle: this.cardStyleSelect.value,
            primaryColor: this.primaryColorInput.value,
            textColor: this.textColorInput.value
        };

        localStorage.setItem('cardData', JSON.stringify(data));
    }

    loadFromLocalStorage() {
        const savedData = localStorage.getItem('cardData');
        if (savedData) {
            try {
                const data = JSON.parse(savedData);

                // 恢复表单数据
                this.avatarInput.value = data.avatar || '';
                this.nameInput.value = data.name || '';
                this.titleInput.value = data.title || '';
                this.companyInput.value = data.company || '';
                this.bioInput.value = data.bio || '';
                this.phoneInput.value = data.phone || '';
                this.emailInput.value = data.email || '';
                this.websiteInput.value = data.website || '';
                this.githubInput.value = data.github || '';
                this.linkedinInput.value = data.linkedin || '';

                // 恢复样式设置
                this.cardStyleSelect.value = data.cardStyle || 'modern';
                this.primaryColorInput.value = data.primaryColor || '#4f46e5';
                this.textColorInput.value = data.textColor || '#1f2937';

            } catch (error) {
                console.error('加载保存的数据失败:', error);
            }
        }
    }

    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // 设置样式
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
            max-width: 300px;
            word-wrap: break-word;
        `;

        // 根据类型设置背景色
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            info: '#3b82f6',
            warning: '#f59e0b'
        };

        notification.style.backgroundColor = colors[type] || colors.info;

        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;

        if (!document.querySelector('#notification-styles')) {
            style.id = 'notification-styles';
            document.head.appendChild(style);
        }

        // 添加到页面
        document.body.appendChild(notification);

        // 3秒后自动移除
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new CardGenerator();
});

// 添加一些实用的全局函数
window.CardUtils = {
    // 验证邮箱格式
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // 验证电话号码
    validatePhone(phone) {
        const re = /^[\+]?[1-9][\d]{0,15}$/;
        return re.test(phone.replace(/[\s\-\(\)]/g, ''));
    },

    // 格式化电话号码
    formatPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 11) {
            return cleaned.replace(/(\d{3})(\d{4})(\d{4})/, '$1 $2 $3');
        }
        return phone;
    },

    // 生成随机颜色
    generateRandomColor() {
        return '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    }
};