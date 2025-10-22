/**
 * 魂斗罗输入系统
 * 精确的按键映射和输入缓冲系统
 */

class InputManager {
    constructor() {
        // 按键状态
        this.keys = {};
        this.prevKeys = {};

        // 按键映射 - 支持双人游戏
        this.keyBindings = {
            player1: {
                left: ['ArrowLeft', 'A'],
                right: ['ArrowRight', 'D'],
                jump: ['X', ' '],
                shoot: ['Z', 'J'],
                down: ['ArrowDown', 'S']
            },
            player2: {
                left: ['Keypad4', 'F'],
                right: ['Keypad6', 'H'],
                jump: ['Keypad8', 'T'],
                shoot: ['Keypad5', 'G'],
                down: ['Keypad2', 'V']
            },
            system: {
                pause: ['Escape', 'P'],
                reset: ['R'],
                debug: ['F1']
            }
        };

        // 输入缓冲 - 用于精确的跳跃和射击时机
        this.inputBuffer = {
            player1: { jump: 0, shoot: 0 },
            player2: { jump: 0, shoot: 0 }
        };

        // 连射系统 - 还原原版自动连射
        this.autoFire = {
            player1: { shooting: false, timer: 0, interval: 8 }, // 8帧间隔
            player2: { shooting: false, timer: 0, interval: 8 }
        };

        // 输入历史 - 用于回放系统
        this.inputHistory = [];
        this.recording = false;
        this.maxHistoryLength = 60 * 60 * 10; // 10分钟

        this.bindEvents();
    }

    bindEvents() {
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // 防止默认行为
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
        });

        // 窗口失去焦点时清除所有按键
        window.addEventListener('blur', () => {
            this.keys = {};
            this.prevKeys = {};
        });
    }

    handleKeyDown(event) {
        const key = event.key;

        // 只在按键状态改变时处理
        if (!this.keys[key]) {
            this.keys[key] = true;

            // 记录输入历史
            if (this.recording) {
                this.recordInput(key, true);
            }

            // 处理按键事件
            this.processKeyEvent(key, 'down', event);
        }
    }

    handleKeyUp(event) {
        const key = event.key;

        this.keys[key] = false;

        // 记录输入历史
        if (this.recording) {
            this.recordInput(key, false);
        }

        // 处理按键事件
        this.processKeyEvent(key, 'up', event);
    }

    processKeyEvent(key, type, event) {
        // 系统按键处理
        if (this.isSystemKey(key)) {
            this.handleSystemKey(key, type);
            return;
        }

        // 玩家按键处理
        const player = this.getPlayerForKey(key);
        if (player) {
            this.handlePlayerKey(player, key, type);
        }
    }

    /**
     * 检查按键是否属于系统控制
     */
    isSystemKey(key) {
        return Object.values(this.keyBindings.system).flat().includes(key);
    }

    /**
     * 获取按键对应的玩家
     */
    getPlayerForKey(key) {
        for (const [player, bindings] of Object.entries(this.keyBindings)) {
            if (player === 'system') continue;

            for (const [action, keys] of Object.entries(bindings)) {
                if (keys.includes(key)) {
                    return player;
                }
            }
        }
        return null;
    }

    /**
     * 获取玩家的按键状态
     */
    isActionPressed(player, action) {
        const keys = this.keyBindings[player][action];
        return keys.some(key => this.keys[key]);
    }

    /**
     * 获取按键按下事件（只在按下的那一帧返回true）
     */
    isActionJustPressed(player, action) {
        const keys = this.keyBindings[player][action];
        const currentPressed = keys.some(key => this.keys[key]);
        const prevPressed = keys.some(key => this.prevKeys[key]);

        return currentPressed && !prevPressed;
    }

    /**
     * 处理玩家按键
     */
    handlePlayerKey(player, key, type) {
        if (type === 'down') {
            // 跳跃输入缓冲
            if (this.keyBindings[player].jump.includes(key)) {
                this.inputBuffer[player].jump = 6; // 6帧缓冲
            }

            // 射击处理
            if (this.keyBindings[player].shoot.includes(key)) {
                if (!this.autoFire[player].shooting) {
                    this.autoFire[player].shooting = true;
                    this.autoFire[player].timer = 0;
                }
            }
        } else if (type === 'up') {
            // 停止连射
            if (this.keyBindings[player].shoot.includes(key)) {
                this.autoFire[player].shooting = false;
            }
        }
    }

    /**
     * 处理系统按键
     */
    handleSystemKey(key, type) {
        if (type === 'down') {
            switch (key) {
                case 'Escape':
                case 'P':
                    if (window.game) {
                        window.game.togglePause();
                    }
                    break;
                case 'R':
                    if (window.game) {
                        window.game.reset();
                    }
                    break;
                case 'F1':
                    if (window.game) {
                        window.game.toggleDebug();
                    }
                    break;
            }
        }
    }

    /**
     * 更新输入系统 - 每帧调用
     */
    update() {
        // 保存上一帧的按键状态
        this.prevKeys = { ...this.keys };

        // 更新输入缓冲
        for (const player of ['player1', 'player2']) {
            if (this.inputBuffer[player].jump > 0) {
                this.inputBuffer[player].jump--;
            }
        }

        // 更新连射计时器
        for (const player of ['player1', 'player2']) {
            if (this.autoFire[player].shooting) {
                this.autoFire[player].timer++;

                // 达到射击间隔，触发射击
                if (this.autoFire[player].timer >= this.autoFire[player].interval) {
                    this.autoFire[player].timer = 0;

                    // 触发射击事件
                    if (window.game) {
                        window.game.handleShoot(player);
                    }
                }
            }
        }
    }

    /**
     * 获取玩家输入状态
     */
    getPlayerInput(player) {
        return {
            left: this.isActionPressed(player, 'left'),
            right: this.isActionPressed(player, 'right'),
            jump: this.inputBuffer[player].jump > 0 || this.isActionPressed(player, 'jump'),
            shoot: this.isActionPressed(player, 'shoot'),
            down: this.isActionPressed(player, 'down'),
            jumpJustPressed: this.inputBuffer[player].jump > 0,
            shootJustPressed: this.isActionJustPressed(player, 'shoot')
        };
    }

    /**
     * 记录输入历史 - 用于回放系统
     */
    recordInput(key, pressed) {
        if (this.inputHistory.length >= this.maxHistoryLength) {
            this.inputHistory.shift(); // 移除最旧的记录
        }

        this.inputHistory.push({
            frame: window.game ? window.game.frameCount : 0,
            key: key,
            pressed: pressed,
            timestamp: Date.now()
        });
    }

    /**
     * 开始录制输入
     */
    startRecording() {
        this.recording = true;
        this.inputHistory = [];
    }

    /**
     * 停止录制输入
     */
    stopRecording() {
        this.recording = false;
        return this.inputHistory;
    }

    /**
     * 获取录制数据
     */
    getRecording() {
        return {
            version: '1.0',
            duration: this.inputHistory.length,
            inputs: this.inputHistory.slice(), // 复制数组
            metadata: {
                playerCount: window.game ? window.game.playerCount : 1,
                level: window.game ? window.game.currentLevel : 1,
                timestamp: Date.now()
            }
        };
    }

    /**
     * 加载录制数据
     */
    loadRecording(recordingData) {
        this.inputHistory = recordingData.inputs || [];
        this.recordingPlayback = {
            data: this.inputHistory,
            index: 0,
            playing: false
        };
    }

    /**
     * 开始回放录制
     */
    startPlayback() {
        if (this.recordingPlayback) {
            this.recordingPlayback.playing = true;
            this.recordingPlayback.index = 0;
        }
    }

    /**
     * 停止回放录制
     */
    stopPlayback() {
        if (this.recordingPlayback) {
            this.recordingPlayback.playing = false;
        }
    }

    /**
     * 更新回放 - 每帧调用
     */
    updatePlayback() {
        if (!this.recordingPlayback || !this.recordingPlayback.playing) return;

        const currentFrame = window.game ? window.game.frameCount : 0;
        const playback = this.recordingPlayback;

        // 处理当前帧的输入
        while (playback.index < playback.data.length &&
               playback.data[playback.index].frame <= currentFrame) {

            const input = playback.data[playback.index];
            this.keys[input.key] = input.pressed;

            playback.index++;
        }

        // 检查回放是否结束
        if (playback.index >= playback.data.length) {
            this.stopPlayback();
            if (window.game) {
                window.game.onPlaybackComplete();
            }
        }
    }

    /**
     * 震动反馈（如果支持）
     */
    vibrate(duration = 50) {
        if (navigator.vibrate) {
            navigator.vibrate(duration);
        }
    }

    /**
     * 重置输入状态
     */
    reset() {
        this.keys = {};
        this.prevKeys = {};
        this.inputBuffer = {
            player1: { jump: 0, shoot: 0 },
            player2: { jump: 0, shoot: 0 }
        };
        this.autoFire = {
            player1: { shooting: false, timer: 0, interval: 8 },
            player2: { shooting: false, timer: 0, interval: 8 }
        };
        this.inputHistory = [];
        this.recording = false;
    }

    /**
     * 获取当前按键状态（用于调试）
     */
    getDebugInfo() {
        const activeKeys = Object.keys(this.keys).filter(key => this.keys[key]);
        return {
            activeKeys: activeKeys,
            buffer: this.inputBuffer,
            autoFire: this.autoFire,
            recording: this.recording,
            historyLength: this.inputHistory.length
        };
    }
}

// 全局输入管理器实例
window.InputManager = InputManager;