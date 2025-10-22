/**
 * 魂斗罗主游戏类
 * 整合所有游戏系统，实现完整的游戏逻辑
 */

class ContraGame extends GameEngine {
    constructor() {
        super();

        // 游戏系统
        this.input = new InputManager();
        this.weapons = new WeaponSystem();
        this.enemyManager = new EnemyManager();
        this.levelManager = new LevelManager();
        this.collision = new CollisionSystem();
        this.effects = new EffectsManager();
        this.audio = new AudioManager();

        // 游戏状态
        this.playerCount = 1;
        this.players = [];
        this.currentLevel = 1;
        this.gameState = 'menu'; // menu, playing, paused, gameOver
        this.score = 0;
        this.highScore = 0;
        this.lives = 3;
        this.continues = 3;

        // 输入回放系统
        this.recording = false;
        this.playback = false;
        this.recordedInputs = [];

        // 调试模式
        this.debugMode = false;
        this.showFPS = true;
        this.showCollisionBoxes = false;

        // 性能监控
        this.performance = {
            frameTime: 0,
            updateTime: 0,
            renderTime: 0,
            collisionChecks: 0,
            entityCount: 0
        };

        // 初始化
        this.initializeGame();
    }

    initializeGame() {
        // 加载高分
        this.loadHighScore();

        // 绑定UI事件
        this.bindUIEvents();

        // 启动游戏循环
        this.startGameLoop();

        console.log('魂斗罗游戏初始化完成');
    }

    /**
     * 游戏主循环
     */
    startGameLoop() {
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    /**
     * 游戏状态管理
     */
    changeState(newState) {
        const oldState = this.gameState;
        this.gameState = newState;

        // 状态切换处理
        switch (newState) {
            case 'menu':
                this.showMenu();
                break;
            case 'playing':
                this.hideMenu();
                this.startLevel();
                break;
            case 'paused':
                this.pauseAudio();
                break;
            case 'gameOver':
                this.handleGameOver();
                break;
        }

        console.log(`游戏状态切换: ${oldState} -> ${newState}`);
    }

    /**
     * 开始游戏
     */
    startGame(playerCount) {
        this.playerCount = playerCount;
        this.score = 0;
        this.lives = 3;
        this.continues = 3;

        // 创建玩家
        this.createPlayers();

        // 加载第一关
        this.loadLevel(1);

        // 切换游戏状态
        this.changeState('playing');

        // 播放开始音效
        if (this.audio) {
            this.audio.playSound('powerup');
        }
    }

    /**
     * 创建玩家
     */
    createPlayers() {
        this.players = [];

        // 玩家1
        const player1 = new Player('player1', 50, 100);
        this.players.push(player1);

        // 玩家2（双人模式）
        if (this.playerCount === 2) {
            const player2 = new Player('player2', 100, 100);
            player2.weapon = 'machinegun'; // 2P开始时有更好的武器
            this.players.push(player2);
        }

        // 更新UI
        this.updateUI();
    }

    /**
     * 加载关卡
     */
    loadLevel(levelNumber) {
        this.currentLevel = levelNumber;

        // 清除现有实体
        this.clearEntities();

        // 加载关卡数据
        if (this.levelManager) {
            this.levelManager.loadLevel(levelNumber);
        }

        // 重置玩家位置
        this.resetPlayerPositions();

        console.log(`加载关卡 ${levelNumber}`);
    }

    /**
     * 清除实体
     */
    clearEntities() {
        if (this.weapons) this.weapons.clear();
        if (this.enemyManager) this.enemyManager.clear();
        if (this.effects) this.effects.clear();
    }

    /**
     * 重置玩家位置
     */
    resetPlayerPositions() {
        this.players.forEach((player, index) => {
            player.x = 50 + index * 50;
            player.y = 100;
            player.vx = 0;
            player.vy = 0;
            player.state = 'idle';
            player.onGround = false;
        });
    }

    /**
     * 固定时间步长更新
     */
    fixedUpdate(dt) {
        if (this.gameState !== 'playing') return;

        const updateStart = performance.now();

        // 更新输入系统
        if (this.input) {
            this.input.update();
        }

        // 更新玩家
        this.updatePlayers(dt);

        // 更新武器系统
        if (this.weapons) {
            this.weapons.update();
        }

        // 更新敌人
        if (this.enemyManager) {
            this.enemyManager.update();
        }

        // 更新关卡
        if (this.levelManager) {
            this.levelManager.update(this.camera.x);
        }

        // 更新特效
        if (this.effects) {
            this.effects.update();
        }

        // 碰撞检测
        this.performCollisionDetection();

        // 更新游戏逻辑
        this.updateGameLogic(dt);

        this.performance.updateTime = performance.now() - updateStart;
    }

    /**
     * 更新玩家
     */
    updatePlayers(dt) {
        this.players.forEach(player => {
            if (player.active) {
                player.update(dt);
            }
        });
    }

    /**
     * 执行碰撞检测
     */
    performCollisionDetection() {
        if (!this.collision) return;

        const collisionStart = performance.now();

        // 更新空间分割
        const entities = [
            ...this.players,
            ...this.weapons.bullets,
            ...this.enemyManager.enemies
        ];

        this.collision.updateSpatialGrid(entities);

        // 玩家碰撞检测
        this.players.forEach(player => {
            if (!player.active || player.state === 'dying') return;

            // 地面碰撞
            const groundCollision = this.collision.checkGroundCollision(player);
            if (groundCollision.hit) {
                player.y = groundCollision.y;
                player.vy = 0;
                player.onGround = true;
            } else {
                player.onGround = false;
            }

            // 天花板碰撞
            const ceilingCollision = this.collision.checkCeilingCollision(player);
            if (ceilingCollision.hit) {
                player.y = ceilingCollision.y;
                player.vy = 0;
            }

            // 墙壁碰撞
            const wallCollision = this.collision.checkWallCollision(player);
            if (wallCollision.hit) {
                player.x = wallCollision.x;
                player.vx = 0;
            }

            // 敌人碰撞
            const enemyCollision = this.collision.checkPlayerEnemyCollision(player);
            if (enemyCollision.hit) {
                player.die();
            }

            // 道具碰撞
            const powerupCollision = this.collision.checkPlayerPowerUpCollision(player);
            if (powerupCollision.hit) {
                powerupCollision.powerup.collect(player);
            }
        });

        // 子弹碰撞检测
        const bullets = this.weapons.getActiveBullets();
        const enemies = this.enemyManager.enemies;
        const players = this.players;

        // 子弹与敌人碰撞
        this.collision.checkCollisions(bullets, enemies);

        // 子弹与地形碰撞
        for (const bullet of bullets) {
            const terrainCollision = this.collision.checkBulletTerrainCollision(bullet);
            if (terrainCollision.hit) {
                this.weapons.deactivateBullet(bullet);
            }
        }

        this.performance.collisionChecks = performance.now() - collisionStart;
    }

    /**
     * 更新游戏逻辑
     */
    updateGameLogic(dt) {
        // 检查关卡完成
        this.checkLevelComplete();

        // 检查游戏结束
        this.checkGameOver();

        // 更新分数
        this.updateScore();

        // 检查输入回放
        if (this.playback) {
            this.input.updatePlayback();
        }
    }

    /**
     * 检查关卡完成
     */
    checkLevelComplete() {
        // 简单的关卡完成条件：到达终点或击败Boss
        const currentSegment = this.levelManager.currentSegment;
        const totalSegments = this.levelManager.currentLevel?.segments?.length || 0;

        if (currentSegment >= totalSegments - 1) {
            // 检查是否击败了Boss
            const bossAlive = this.enemyManager.enemies.some(enemy => enemy.isBoss);
            if (!bossAlive) {
                this.levelComplete();
            }
        }
    }

    /**
     * 关卡完成
     */
    levelComplete() {
        console.log('关卡完成！');

        // 奖励分数
        this.score += 50000;

        // 特效
        if (this.effects) {
            this.effects.createPowerUpEffect(this.camera.x + 128, 100);
        }

        // 音效
        if (this.audio) {
            this.audio.playSound('1up');
        }

        // 进入下一关
        setTimeout(() => {
            this.nextLevel();
        }, 2000);
    }

    /**
     * 下一关
     */
    nextLevel() {
        const nextLevelNumber = this.currentLevel + 1;

        if (this.levelManager.levels[nextLevelNumber]) {
            this.loadLevel(nextLevelNumber);
        } else {
            // 游戏通关
            this.gameComplete();
        }
    }

    /**
     * 游戏通关
     */
    gameComplete() {
        console.log('恭喜通关！');
        this.saveHighScore();
        this.changeState('menu');
    }

    /**
     * 检查游戏结束
     */
    checkGameOver() {
        const allPlayersDead = this.players.every(player =>
            player.lives <= 0 && player.state === 'dying'
        );

        if (allPlayersDead && this.continues <= 0) {
            this.gameOver();
        }
    }

    /**
     * 游戏结束
     */
    gameOver() {
        console.log('游戏结束');
        this.saveHighScore();
        this.changeState('gameOver');

        // 显示游戏结束画面
        setTimeout(() => {
            this.changeState('menu');
        }, 3000);
    }

    /**
     * 更新分数
     */
    updateScore() {
        let totalScore = 0;
        this.players.forEach(player => {
            totalScore += player.score;
        });

        this.score = totalScore;

        // 更新高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
        }
    }

    /**
     * 渲染函数
     */
    render(interpolation) {
        const renderStart = performance.now();

        // 清空画布
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

        // 保存渲染状态
        this.ctx.save();

        // 应用相机变换
        this.ctx.translate(-Math.floor(this.camera.x), -Math.floor(this.camera.y));

        // 渲染关卡
        if (this.levelManager) {
            this.levelManager.render(this.ctx, this.camera);
        }

        // 渲染敌人
        if (this.enemyManager) {
            this.enemyManager.render(this.ctx, this.camera);
        }

        // 渲染玩家
        this.renderPlayers(interpolation);

        // 渲染子弹
        if (this.weapons) {
            this.weapons.render(this.ctx, this.camera);
        }

        // 渲染特效
        if (this.effects) {
            this.effects.render(this.ctx, this.camera);
        }

        // 恢复渲染状态
        this.ctx.restore();

        // 渲染UI
        this.renderUI();

        // 调试渲染
        if (this.debugMode) {
            this.renderDebug();
        }

        this.performance.renderTime = performance.now() - renderStart;
    }

    /**
     * 渲染玩家（带插值）
     */
    renderPlayers(interpolation) {
        this.players.forEach(player => {
            if (player.active) {
                player.render(this.ctx, this.camera);
            }
        });
    }

    /**
     * 渲染UI
     */
    renderUI() {
        // 分数和生命
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '12px monospace';

        // 玩家1信息
        this.ctx.fillText(`1P`, 10, 20);
        this.ctx.fillText(`生命: ${this.players[0]?.lives || 0}`, 10, 35);
        this.ctx.fillText(`分数: ${this.players[0]?.score || 0}`, 10, 50);

        // 玩家2信息（双人模式）
        if (this.playerCount === 2) {
            this.ctx.fillText(`2P`, 10, 70);
            this.ctx.fillText(`生命: ${this.players[1]?.lives || 0}`, 10, 85);
            this.ctx.fillText(`分数: ${this.players[1]?.score || 0}`, 10, 100);
        }

        // 高分
        this.ctx.fillText(`高分: ${this.highScore}`, 10, 120);

        // 当前关卡
        if (this.levelManager) {
            const levelInfo = this.levelManager.getLevelInfo();
            if (levelInfo) {
                this.ctx.fillText(`关卡: ${levelInfo.name}`, 10, 140);
            }
        }

        // 暂停提示
        if (this.gameState === 'paused') {
            this.ctx.fillStyle = '#ffff00';
            this.ctx.font = '16px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('暂停', this.WIDTH / 2, this.HEIGHT / 2);
            this.ctx.textAlign = 'left';
        }
    }

    /**
     * 渲染调试信息
     */
    renderDebug() {
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '10px monospace';

        const debugInfo = [
            `FPS: ${Math.round(1000 / this.performance.frameTime)}`,
            `Frame: ${this.performance.frameTime.toFixed(2)}ms`,
            `Update: ${this.performance.updateTime.toFixed(2)}ms`,
            `Render: ${this.performance.renderTime.toFixed(2)}ms`,
            `Entities: ${this.players.length + this.enemyManager.enemies.length}`,
            `Bullets: ${this.weapons.bullets.length}`,
            `Camera: ${Math.floor(this.camera.x)}, ${Math.floor(this.camera.y)}`,
            `State: ${this.gameState}`
        ];

        debugInfo.forEach((info, index) => {
            this.ctx.fillText(info, this.WIDTH - 150, 20 + index * 12);
        });

        // 渲染碰撞系统调试信息
        if (this.collision) {
            this.collision.renderDebug(this.ctx, this.camera);
        }
    }

    /**
     * 处理射击
     */
    handleShoot(playerId) {
        const player = this.players.find(p => p.id === playerId);
        if (!player || player.state === 'dying') return;

        const bullets = this.weapons.fireBullet(
            playerId,
            player.x + (player.facing > 0 ? player.width : 0),
            player.y + player.height / 2,
            player.facing,
            player.weapon,
            player.bulletLevel
        );

        // 枪口火焰效果
        if (this.effects) {
            this.effects.createMuzzleFlash(
                player.x + (player.facing > 0 ? player.width : 0),
                player.y + player.height / 2,
                player.facing,
                player.weapon
            );
        }
    }

    /**
     * 暂停/继续游戏
     */
    togglePause() {
        if (this.gameState === 'playing') {
            this.changeState('paused');
        } else if (this.gameState === 'paused') {
            this.changeState('playing');
        }
    }

    /**
     * 重置游戏
     */
    reset() {
        this.changeState('menu');
        this.clearEntities();
        this.players = [];
        this.score = 0;
        this.currentLevel = 1;
    }

    /**
     * 切换调试模式
     */
    toggleDebug() {
        this.debugMode = !this.debugMode;
        console.log(`调试模式: ${this.debugMode ? '开启' : '关闭'}`);
    }

    /**
     * UI事件绑定
     */
    bindUIEvents() {
        // 菜单事件已在HTML中绑定
        // 这里可以添加更多UI事件
    }

    /**
     * 显示菜单
     */
    showMenu() {
        document.getElementById('menu').classList.remove('hidden');
        document.getElementById('ui').classList.add('hidden');
    }

    /**
     * 隐藏菜单
     */
    hideMenu() {
        document.getElementById('menu').classList.add('hidden');
        document.getElementById('ui').classList.remove('hidden');
    }

    /**
     * 显示操作说明
     */
    showControls() {
        alert('操作说明:\n' +
              '移动: ←→ 或 A/D\n' +
              '跳跃: X/空格\n' +
              '射击: Z/J\n' +
              '下蹲: ↓/S\n' +
              '暂停: ESC/P');
    }

    /**
     * 显示设置
     */
    showSettings() {
        const settings = [
            '音效: ' + (this.audio.sfxEnabled ? '开启' : '关闭'),
            '音乐: ' + (this.audio.musicEnabled ? '开启' : '关闭'),
            '主音量: ' + Math.round(this.audio.masterVolume * 100) + '%',
            '音效音量: ' + Math.round(this.audio.sfxVolume * 100) + '%',
            '音乐音量: ' + Math.round(this.audio.musicVolume * 100) + '%'
        ].join('\n');

        alert('游戏设置:\n' + settings);
    }

    /**
     * 更新UI
     */
    updateUI() {
        // 更新玩家信息显示
        if (this.players[0]) {
            document.getElementById('p1Lives').textContent = this.players[0].lives;
            document.getElementById('p1Score').textContent = this.players[0].score;
        }

        if (this.players[1]) {
            document.getElementById('p2Lives').textContent = this.players[1].lives;
            document.getElementById('p2Score').textContent = this.players[1].score;
            document.getElementById('p2UI').classList.remove('hidden');
        } else {
            document.getElementById('p2UI').classList.add('hidden');
        }
    }

    /**
     * 暂停音频
     */
    pauseAudio() {
        if (this.audio) {
            this.audio.pauseMusic();
        }
    }

    /**
     * 本地存储
     */
    saveHighScore() {
        if (this.score > this.highScore) {
            localStorage.setItem('contraHighScore', this.score);
            this.highScore = this.score;
        }
    }

    loadHighScore() {
        const saved = localStorage.getItem('contraHighScore');
        if (saved) {
            this.highScore = parseInt(saved);
        }
    }

    /**
     * 获取玩家
     */
    getPlayer(playerId) {
        return this.players.find(p => p.id === playerId);
    }

    /**
     * 添加子弹
     */
    addBullet(bullet) {
        if (this.weapons) {
            this.weapons.bullets.push(bullet);
        }
    }

    /**
     * 回放完成
     */
    onPlaybackComplete() {
        console.log('输入回放完成');
        this.playback = false;
    }
}

// 全局游戏实例
window.game = new ContraGame();

// 暴露全局函数供HTML调用
window.startGame = (playerCount) => game.startGame(playerCount);
window.showControls = () => game.showControls();
window.showSettings = () => game.showSettings();