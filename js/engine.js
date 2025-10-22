/**
 * 魂斗罗游戏引擎
 * 基于 Canvas 2D 的像素级精确渲染系统
 */

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // 游戏常量 - 基于原版魂斗罗的分辨率和物理参数
        this.WIDTH = 256;      // 原始 FC 分辨率宽度
        this.HEIGHT = 224;     // 原始 FC 分辨率高度
        this.SCALE = 2;        // 渲染缩放倍数
        this.FPS = 60;         // 目标帧率
        this.FIXED_DT = 1000 / this.FPS; // 固定时间步长

        // 物理常量 - 精确还原原版手感
        this.GRAVITY = 0.5;    // 重力加速度
        this.MAX_FALL_SPEED = 8;
        this.PLAYER_SPEED = 2; // 玩家移动速度
        this.JUMP_POWER = -8;  // 跳跃初速度

        // 游戏状态
        this.currentState = 'menu'; // menu, playing, paused, gameOver
        this.frameCount = 0;
        this.lastTime = 0;
        this.accumulator = 0;

        // 渲染相关
        this.camera = { x: 0, y: 0 };
        this.backgroundLayers = [];
        this.spriteSheets = new Map();

        // 对象池 - 优化性能
        this.objectPools = {
            bullets: [],
            enemies: [],
            effects: [],
            powerups: []
        };

        // 初始化渲染上下文
        this.initRendering();

        // 性能监控
        this.performance = {
            frameTime: 0,
            updateTime: 0,
            renderTime: 0,
            fps: 60
        };
    }

    initRendering() {
        // 设置 Canvas 尺寸和渲染质量
        this.canvas.width = this.WIDTH;
        this.canvas.height = this.HEIGHT;
        this.canvas.style.width = (this.WIDTH * this.SCALE) + 'px';
        this.canvas.style.height = (this.HEIGHT * this.SCALE) + 'px';

        // 禁用图像平滑以保持像素风格
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.webkitImageSmoothingEnabled = false;
        this.ctx.mozImageSmoothingEnabled = false;

        // 设置像素完美的渲染
        this.ctx.translate(0.5, 0.5); // 像素对齐
    }

    /**
     * 主游戏循环 - 使用固定时间步长确保物理一致性
     */
    gameLoop(currentTime) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        // 性能监控开始
        const frameStart = performance.now();

        // 固定时间步长更新
        this.accumulator += deltaTime;

        while (this.accumulator >= this.FIXED_DT) {
            const updateStart = performance.now();
            this.fixedUpdate(this.FIXED_DT);
            this.performance.updateTime = performance.now() - updateStart;
            this.accumulator -= this.FIXED_DT;
        }

        // 渲染 - 带有插值以平滑视觉
        const renderStart = performance.now();
        const interpolation = this.accumulator / this.FIXED_DT;
        this.render(interpolation);
        this.performance.renderTime = performance.now() - renderStart;

        // 性能监控结束
        this.performance.frameTime = performance.now() - frameStart;
        this.frameCount++;

        // FPS 计算
        if (this.frameCount % 60 === 0) {
            this.performance.fps = Math.round(1000 / this.performance.frameTime);
        }

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    /**
     * 固定时间步长更新 - 确保物理一致性
     */
    fixedUpdate(dt) {
        if (this.currentState === 'playing') {
            // 更新所有游戏系统
            this.updateEntities(dt);
            this.updatePhysics(dt);
            this.updateCamera(dt);
            this.updateEffects(dt);
            this.checkCollisions();
            this.updateGameLogic(dt);
        }
    }

    /**
     * 渲染函数 - 支持插值平滑
     */
    render(interpolation) {
        // 清空画布
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

        // 保存渲染状态
        this.ctx.save();

        // 应用相机变换
        this.ctx.translate(-Math.floor(this.camera.x), -Math.floor(this.camera.y));

        // 渲染背景层
        this.renderBackground();

        // 渲染游戏对象（带插值）
        this.renderEntities(interpolation);

        // 渲染特效
        this.renderEffects();

        // 渲染UI
        this.ctx.restore();
        this.renderUI();

        // 调试渲染
        if (this.debugMode) {
            this.renderDebug();
        }
    }

    /**
     * 相机系统 - 平滑跟随玩家
     */
    updateCamera(dt) {
        if (!this.player) return;

        const targetX = this.player.x - this.WIDTH / 2;
        const targetY = this.player.y - this.HEIGHT / 2;

        // 平滑相机跟随
        const lerpFactor = 0.1;
        this.camera.x += (targetX - this.camera.x) * lerpFactor;
        this.camera.y += (targetY - this.camera.y) * lerpFactor;

        // 限制相机边界
        if (this.currentLevel) {
            this.camera.x = Math.max(0, Math.min(this.camera.x, this.currentLevel.width - this.WIDTH));
            this.camera.y = Math.max(0, Math.min(this.camera.y, this.currentLevel.height - this.HEIGHT));
        }
    }

    /**
     * 精灵渲染系统
     */
    drawSprite(sprite, x, y, flipX = false, flipY = false, rotation = 0) {
        if (!sprite || !sprite.image) return;

        this.ctx.save();

        // 应用变换
        this.ctx.translate(Math.floor(x + sprite.width / 2), Math.floor(y + sprite.height / 2));

        if (rotation !== 0) {
            this.ctx.rotate(rotation);
        }

        if (flipX || flipY) {
            this.ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        }

        // 绘制精灵
        this.ctx.drawImage(
            sprite.image,
            sprite.x, sprite.y, sprite.width, sprite.height,
            -sprite.width / 2, -sprite.height / 2, sprite.width, sprite.height
        );

        this.ctx.restore();
    }

    /**
     * 像素级精确的矩形绘制
     */
    drawPixelRect(x, y, width, height, color) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(width), Math.floor(height));
    }

    /**
     * 对象池管理 - 优化性能
     */
    getObjectFromPool(poolType, classType) {
        const pool = this.objectPools[poolType];
        if (pool.length > 0) {
            return pool.pop();
        }
        return new classType();
    }

    returnObjectToPool(poolType, obj) {
        const pool = this.objectPools[poolType];
        obj.reset(); // 假设对象有reset方法
        pool.push(obj);
    }

    /**
     * 性能监控
     */
    renderDebug() {
        this.ctx.fillStyle = '#0f0';
        this.ctx.font = '10px monospace';

        const debugInfo = [
            `FPS: ${this.performance.fps}`,
            `Frame: ${this.performance.frameTime.toFixed(2)}ms`,
            `Update: ${this.performance.updateTime.toFixed(2)}ms`,
            `Render: ${this.performance.renderTime.toFixed(2)}ms`,
            `Entities: ${this.entities ? this.entities.length : 0}`,
            `Camera: ${Math.floor(this.camera.x)}, ${Math.floor(this.camera.y)}`
        ];

        debugInfo.forEach((info, index) => {
            this.ctx.fillText(info, 10, 20 + index * 12);
        });
    }

    /**
     * 状态管理
     */
    changeState(newState) {
        this.currentState = newState;

        // 状态切换时的清理工作
        switch (newState) {
            case 'menu':
                this.cleanupGame();
                break;
            case 'playing':
                this.initGame();
                break;
            case 'paused':
                this.pauseGame();
                break;
            case 'gameOver':
                this.handleGameOver();
                break;
        }
    }

    /**
     * 游戏初始化
     */
    initGame() {
        this.entities = [];
        this.bullets = [];
        this.enemies = [];
        this.effects = [];
        this.powerups = [];

        this.score = 0;
        this.lives = 3;
        this.currentLevel = null;

        // 创建玩家
        this.createPlayer();

        // 加载关卡
        this.loadLevel(1);
    }

    /**
     * 清理游戏资源
     */
    cleanupGame() {
        this.entities = [];
        this.bullets = [];
        this.enemies = [];
        this.effects = [];
        this.powerups = [];
        this.player = null;
        this.camera = { x: 0, y: 0 };
    }

    // 抽象方法 - 子类需要实现
    updateEntities(dt) { /* 子类实现 */ }
    updatePhysics(dt) { /* 子类实现 */ }
    updateEffects(dt) { /* 子类实现 */ }
    checkCollisions() { /* 子类实现 */ }
    updateGameLogic(dt) { /* 子类实现 */ }
    renderBackground() { /* 子类实现 */ }
    renderEntities(interpolation) { /* 子类实现 */ }
    renderEffects() { /* 子类实现 */ }
    renderUI() { /* 子类实现 */ }
    createPlayer() { /* 子类实现 */ }
    loadLevel(levelNum) { /* 子类实现 */ }
    pauseGame() { /* 子类实现 */ }
    handleGameOver() { /* 子类实现 */ }
}

// 全局引擎实例
window.Engine = GameEngine;