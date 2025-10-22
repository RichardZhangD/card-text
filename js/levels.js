/**
 * 魂斗罗关卡系统
 * 数据驱动的关卡设计和场景管理
 */

class LevelManager {
    constructor() {
        this.currentLevel = null;
        this.levels = {};
        this.segments = [];
        this.currentSegment = 0;
        this.cameraBounds = { left: 0, right: 0, top: 0, bottom: 0 };

        // 关卡数据 - 基于原版魂斗罗第一关
        this.initializeLevels();

        // 背景层管理
        this.backgroundLayers = [];
        this.parallaxOffset = 0;

        // 地形和碰撞
        this.terrain = [];
        this.platforms = [];
        this.obstacles = [];

        // 敌人生成系统
        this.spawnPoints = [];
        this.spawnTimer = 0;
        this.spawnInterval = 30;
        this.activeEnemies = 0;
        this.maxActiveEnemies = 8;

        // 道具和秘密区域
        this.powerups = [];
        this.secretAreas = [];
        this.checkpoints = [];

        // 关卡事件
        this.levelEvents = [];
        this.eventTimer = 0;
    }

    initializeLevels() {
        // 第一关 - 丛林基地 (Jungle)
        this.levels[1] = {
            name: '丛林基地',
            theme: 'jungle',
            width: 2048,
            height: 224,
            type: 'horizontal', // horizontal, vertical, boss
            music: 'jungleTheme',
            background: 'jungle',
            segments: [
                {
                    id: 1,
                    name: '丛林入口',
                    startX: 0,
                    endX: 512,
                    terrain: this.generateJungleTerrain(0, 512),
                    enemies: this.generateJungleEnemies(0, 512),
                    powerups: this.generatePowerups(0, 512),
                    secrets: this.generateSecrets(0, 512)
                },
                {
                    id: 2,
                    name: '敌军营地',
                    startX: 512,
                    endX: 1024,
                    terrain: this.generateCampTerrain(512, 1024),
                    enemies: this.generateCampEnemies(512, 1024),
                    powerups: this.generatePowerups(512, 1024),
                    secrets: this.generateSecrets(512, 1024)
                },
                {
                    id: 3,
                    name: '瀑布区域',
                    startX: 1024,
                    endX: 1536,
                    terrain: this.generateWaterfallTerrain(1024, 1536),
                    enemies: this.generateWaterfallEnemies(1024, 1536),
                    powerups: this.generatePowerups(1024, 1536),
                    secrets: this.generateSecrets(1024, 1536)
                },
                {
                    id: 4,
                    name: 'Boss房间',
                    startX: 1536,
                    endX: 2048,
                    terrain: this.generateBossRoomTerrain(1536, 2048),
                    enemies: this.generateBossRoomEnemies(1536, 2048),
                    boss: true,
                    bossType: 'boss1'
                }
            ]
        };

        // 第二关 - 基地内部 (Base Interior)
        this.levels[2] = {
            name: '基地内部',
            theme: 'base',
            width: 2048,
            height: 224,
            type: 'horizontal',
            music: 'baseTheme',
            background: 'base',
            segments: [
                {
                    id: 1,
                    name: '入口走廊',
                    startX: 0,
                    endX: 512,
                    terrain: this.generateBaseTerrain(0, 512),
                    enemies: this.generateBaseEnemies(0, 512)
                },
                {
                    id: 2,
                    name: '武器库',
                    startX: 512,
                    endX: 1024,
                    terrain: this.generateArmoryTerrain(512, 1024),
                    enemies: this.generateArmoryEnemies(512, 1024)
                },
                {
                    id: 3,
                    name: '核心区域',
                    startX: 1024,
                    endX: 1536,
                    terrain: this.generateCoreTerrain(1024, 1536),
                    enemies: this.generateCoreEnemies(1024, 1536)
                },
                {
                    id: 4,
                    name: 'Boss房间',
                    startX: 1536,
                    endX: 2048,
                    terrain: this.generateBossRoomTerrain(1536, 2048),
                    enemies: this.generateBossRoomEnemies(1536, 2048),
                    boss: true,
                    bossType: 'boss2'
                }
            ]
        };
    }

    /**
     * 生成丛林地形
     */
    generateJungleTerrain(startX, endX) {
        const terrain = [];
        const width = endX - startX;

        // 地面
        for (let x = startX; x < endX; x += 16) {
            terrain.push({
                x: x,
                y: 200,
                width: 16,
                height: 24,
                type: 'ground',
                destructible: false,
                sprite: 'ground'
            });
        }

        // 平台
        const platforms = [
            { x: startX + 100, y: 150, width: 48 },
            { x: startX + 200, y: 120, width: 32 },
            { x: startX + 350, y: 140, width: 64 }
        ];

        platforms.forEach(platform => {
            for (let x = platform.x; x < platform.x + platform.width; x += 16) {
                terrain.push({
                    x: x,
                    y: platform.y,
                    width: 16,
                    height: 8,
                    type: 'platform',
                    destructible: false,
                    sprite: 'platform'
                });
            }
        });

        // 可破坏方块
        const destructibles = [
            { x: startX + 150, y: 184, width: 16, height: 16 },
            { x: startX + 300, y: 184, width: 16, height: 16 }
        ];

        destructibles.forEach(block => {
            terrain.push({
                x: block.x,
                y: block.y,
                width: block.width,
                height: block.height,
                type: 'destructible',
                destructible: true,
                health: 1,
                sprite: 'crate'
            });
        });

        return terrain;
    }

    /**
     * 生成营地地形
     */
    generateCampTerrain(startX, endX) {
        const terrain = [];

        // 地面
        for (let x = startX; x < endX; x += 16) {
            terrain.push({
                x: x,
                y: 200,
                width: 16,
                height: 24,
                type: 'ground',
                destructible: false,
                sprite: 'concrete'
            });
        }

        // 建筑物
        const buildings = [
            { x: startX + 80, y: 120, width: 64, height: 80 },
            { x: startX + 200, y: 100, width: 48, height: 100 },
            { x: startX + 320, y: 140, width: 32, height: 60 }
        ];

        buildings.forEach(building => {
            for (let x = building.x; x < building.x + building.width; x += 16) {
                for (let y = building.y; y < 200; y += 16) {
                    terrain.push({
                        x: x,
                        y: y,
                        width: 16,
                        height: 16,
                        type: 'building',
                        destructible: true,
                        health: 2,
                        sprite: 'wall'
                    });
                }
            }
        });

        return terrain;
    }

    /**
     * 生成瀑布地形
     */
    generateWaterfallTerrain(startX, endX) {
        const terrain = [];

        // 地面（有高低差）
        let groundHeight = 200;
        for (let x = startX; x < endX; x += 16) {
            // 创建地形起伏
            if (x > startX + 100 && x < startX + 200) {
                groundHeight = 180;
            } else if (x > startX + 200 && x < startX + 300) {
                groundHeight = 160;
            } else {
                groundHeight = 200;
            }

            terrain.push({
                x: x,
                y: groundHeight,
                width: 16,
                height: 224 - groundHeight,
                type: 'ground',
                destructible: false,
                sprite: 'rock'
            });
        }

        // 瀑布效果区域
        for (let x = startX + 250; x < startX + 280; x += 4) {
            for (let y = 50; y < 160; y += 8) {
                terrain.push({
                    x: x,
                    y: y,
                    width: 4,
                    height: 8,
                    type: 'waterfall',
                    destructible: false,
                    sprite: 'water',
                    animated: true
                });
            }
        }

        return terrain;
    }

    /**
     * 生成Boss房间地形
     */
    generateBossRoomTerrain(startX, endX) {
        const terrain = [];

        // Boss房间地面
        for (let x = startX; x < endX; x += 16) {
            terrain.push({
                x: x,
                y: 200,
                width: 16,
                height: 24,
                type: 'ground',
                destructible: false,
                sprite: 'metal'
            });
        }

        // Boss平台
        const bossPlatforms = [
            { x: startX + 200, y: 120, width: 96 },
            { x: startX + 400, y: 140, width: 64 },
            { x: startX + 550, y: 100, width: 80 }
        ];

        bossPlatforms.forEach(platform => {
            for (let x = platform.x; x < platform.x + platform.width; x += 16) {
                terrain.push({
                    x: x,
                    y: platform.y,
                    width: 16,
                    height: 8,
                    type: 'platform',
                    destructible: false,
                    sprite: 'metal'
                });
            }
        });

        return terrain;
    }

    /**
     * 生成敌人
     */
    generateJungleEnemies(startX, endX) {
        const enemies = [];

        // 普通士兵
        for (let i = 0; i < 5; i++) {
            enemies.push({
                x: startX + 80 + i * 80,
                y: 176,
                type: 'soldier',
                behavior: 'patrol',
                patrolArea: { start: startX + 50, end: startX + 200 }
            });
        }

        // 狙击手
        enemies.push({
            x: startX + 300,
            y: 96,
            type: 'sniper',
            behavior: 'stationary'
        });

        // 突击兵
        enemies.push({
            x: startX + 400,
            y: 176,
            type: 'runner',
            behavior: 'charge'
        });

        return enemies;
    }

    generateCampEnemies(startX, endX) {
        const enemies = [];

        // 炮塔
        enemies.push({
            x: startX + 100,
            y: 176,
            type: 'turret',
            behavior: 'turret'
        });

        // 飞行兵
        enemies.push({
            x: startX + 250,
            y: 120,
            type: 'flyer',
            behavior: 'fly'
        });

        // 重炮
        enemies.push({
            x: startX + 400,
            y: 176,
            type: 'cannon',
            behavior: 'artillery'
        });

        return enemies;
    }

    generateWaterfallEnemies(startX, endX) {
        const enemies = [];

        // 混合敌人类型
        for (let i = 0; i < 3; i++) {
            enemies.push({
                x: startX + 100 + i * 120,
                y: 156,
                type: 'soldier',
                behavior: 'patrol'
            });
        }

        enemies.push({
            x: startX + 200,
            y: 80,
            type: 'flyer',
            behavior: 'fly'
        });

        return enemies;
    }

    generateBossRoomEnemies(startX, endX) {
        // Boss房间没有普通敌人，只有Boss
        return [];
    }

    /**
     * 生成道具
     */
    generatePowerups(startX, endX) {
        const powerups = [];

        // 随机道具
        const powerupPositions = [
            { x: startX + 150, y: 140 },
            { x: startX + 350, y: 160 },
            { x: startX + 500, y: 120 }
        ];

        powerupPositions.forEach(pos => {
            if (Math.random() < 0.7) { // 70%概率出现道具
                powerups.push({
                    x: pos.x,
                    y: pos.y,
                    type: this.getRandomPowerupType()
                });
            }
        });

        return powerups;
    }

    getRandomPowerupType() {
        const types = ['machinegun', 'laser', 'fireball', 'spread'];
        return types[Math.floor(Math.random() * types.length)];
    }

    /**
     * 生成秘密区域
     */
    generateSecrets(startX, endX) {
        const secrets = [];

        // 隐藏道具区域
        if (Math.random() < 0.3) {
            secrets.push({
                x: startX + 200,
                y: 80,
                width: 32,
                height: 32,
                type: 'hidden_powerup',
                reward: this.getRandomPowerupType(),
                trigger: 'shoot' // shoot, proximity, jump
            });
        }

        // 传送门
        if (Math.random() < 0.1) {
            secrets.push({
                x: startX + 400,
                y: 170,
                width: 24,
                height: 24,
                type: 'teleporter',
                destination: { x: startX + 100, y: 100 }
            });
        }

        return secrets;
    }

    /**
     * 加载关卡
     */
    loadLevel(levelNumber) {
        const levelData = this.levels[levelNumber];
        if (!levelData) {
            console.error(`关卡 ${levelNumber} 不存在`);
            return false;
        }

        this.currentLevel = levelData;
        this.currentSegment = 0;

        // 清除现有数据
        this.clearLevel();

        // 加载第一个片段
        this.loadSegment(0);

        // 设置相机边界
        this.updateCameraBounds();

        // 播放关卡音乐
        if (window.game.audio) {
            window.game.audio.playMusic(levelData.music);
        }

        return true;
    }

    /**
     * 加载关卡片段
     */
    loadSegment(segmentIndex) {
        if (!this.currentLevel || segmentIndex >= this.currentLevel.segments.length) {
            return false;
        }

        const segment = this.currentLevel.segments[segmentIndex];
        this.currentSegment = segmentIndex;

        // 加载地形
        this.terrain = [...segment.terrain];

        // 加载敌人生成点
        this.spawnPoints = [...segment.enemies];

        // 加载道具
        this.powerups = [];
        if (segment.powerups) {
            segment.powerups.forEach(powerupData => {
                this.powerups.push(new PowerUp(powerupData.x, powerupData.y, powerupData.type));
            });
        }

        // 加载秘密区域
        this.secretAreas = segment.secrets || [];

        // 加载Boss
        if (segment.boss) {
            this.loadBoss(segment.bossType);
        }

        return true;
    }

    /**
     * 加载Boss
     */
    loadBoss(bossType) {
        if (!window.game.enemyManager) return;

        const bossX = this.currentLevel.width - 200;
        const bossY = 150;

        window.game.enemyManager.spawnBoss(bossX, bossY, bossType);
    }

    /**
     * 更新关卡
     */
    update(cameraX) {
        // 更新敌人生成
        this.updateEnemySpawning(cameraX);

        // 更新道具
        this.updatePowerups();

        // 检查秘密区域触发
        this.checkSecretTriggers();

        // 检查关卡进度
        this.checkLevelProgress(cameraX);

        // 更新背景视差效果
        this.updateParallax(cameraX);
    }

    /**
     * 更新敌人生成
     */
    updateEnemySpawning(cameraX) {
        this.spawnTimer++;

        if (this.spawnTimer >= this.spawnInterval && this.activeEnemies < this.maxActiveEnemies) {
            this.spawnTimer = 0;

            // 找到相机视野内的生成点
            const visibleSpawns = this.spawnPoints.filter(spawn => {
                return spawn.x >= cameraX - 100 && spawn.x <= cameraX + window.game.engine.WIDTH + 100;
            });

            if (visibleSpawns.length > 0) {
                const spawn = visibleSpawns[Math.floor(Math.random() * visibleSpawns.length)];

                if (window.game.enemyManager) {
                    window.game.enemyManager.spawnEnemy(spawn.x, spawn.y, spawn.type, spawn);
                    this.activeEnemies++;
                }
            }
        }
    }

    /**
     * 更新道具
     */
    updatePowerups() {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            powerup.update();

            // 检查玩家收集
            if (window.game.players) {
                for (const player of window.game.players) {
                    if (player.intersects(powerup)) {
                        powerup.collect(player);
                        this.powerups.splice(i, 1);
                        break;
                    }
                }
            }
        }
    }

    /**
     * 检查秘密区域触发
     */
    checkSecretTriggers() {
        for (const secret of this.secretAreas) {
            if (secret.triggered) continue;

            let shouldTrigger = false;

            switch (secret.trigger) {
                case 'shoot':
                    // 检查子弹击中
                    if (window.game.weapons) {
                        const bullets = window.game.weapons.getActiveBullets();
                        for (const bullet of bullets) {
                            if (this.intersectsRect(bullet, secret)) {
                                shouldTrigger = true;
                                break;
                            }
                        }
                    }
                    break;

                case 'proximity':
                    // 检查玩家接近
                    if (window.game.players) {
                        for (const player of window.game.players) {
                            if (this.intersectsRect(player, secret)) {
                                shouldTrigger = true;
                                break;
                            }
                        }
                    }
                    break;

                case 'jump':
                    // 检查玩家在特定位置跳跃
                    if (window.game.players) {
                        for (const player of window.game.players) {
                            if (player.state === 'jumping' && this.intersectsRect(player, secret)) {
                                shouldTrigger = true;
                                break;
                            }
                        }
                    }
                    break;
            }

            if (shouldTrigger) {
                this.triggerSecret(secret);
                secret.triggered = true;
            }
        }
    }

    /**
     * 触发秘密区域
     */
    triggerSecret(secret) {
        switch (secret.type) {
            case 'hidden_powerup':
                // 生成道具
                if (window.game.enemyManager) {
                    window.game.enemyManager.spawnPowerup(secret.x, secret.y, secret.reward);
                }
                break;

            case 'teleporter':
                // 传送玩家
                if (window.game.players && secret.destination) {
                    for (const player of window.game.players) {
                        player.x = secret.destination.x;
                        player.y = secret.destination.y;
                    }
                }
                break;
        }

        // 特效
        if (window.game.effects) {
            window.game.effects.createSecretEffect(secret.x + secret.width / 2, secret.y + secret.height / 2);
        }
    }

    /**
     * 检查关卡进度
     */
    checkLevelProgress(cameraX) {
        const nextSegmentIndex = this.currentSegment + 1;

        if (nextSegmentIndex < this.currentLevel.segments.length) {
            const nextSegment = this.currentLevel.segments[nextSegmentIndex];

            // 当相机接近下一个片段时加载
            if (cameraX >= nextSegment.startX - window.game.engine.WIDTH) {
                this.loadSegment(nextSegmentIndex);
            }
        }
    }

    /**
     * 更新视差背景
     */
    updateParallax(cameraX) {
        this.parallaxOffset = cameraX * 0.5; // 视差系数
    }

    /**
     * 更新相机边界
     */
    updateCameraBounds() {
        if (!this.currentLevel) return;

        this.cameraBounds = {
            left: 0,
            right: Math.max(0, this.currentLevel.width - window.game.engine.WIDTH),
            top: 0,
            bottom: Math.max(0, this.currentLevel.height - window.game.engine.HEIGHT)
        };
    }

    /**
     * 碰撞检测
     */
    checkTerrainCollision(entity) {
        const collisions = {
            ground: null,
            ceiling: null,
            left: null,
            right: null
        };

        for (const block of this.terrain) {
            if (this.intersectsRect(entity, block)) {
                // 计算碰撞方向
                const overlapX = Math.min(entity.x + entity.width - block.x, block.x + block.width - entity.x);
                const overlapY = Math.min(entity.y + entity.height - block.y, block.y + block.height - entity.y);

                if (overlapX < overlapY) {
                    // 水平碰撞
                    if (entity.x < block.x) {
                        collisions.right = block;
                    } else {
                        collisions.left = block;
                    }
                } else {
                    // 垂直碰撞
                    if (entity.y < block.y) {
                        collisions.ground = block;
                    } else {
                        collisions.ceiling = block;
                    }
                }
            }
        }

        return collisions;
    }

    /**
     * 矩形相交检测
     */
    intersectsRect(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    /**
     * 渲染关卡
     */
    render(ctx, camera) {
        // 渲染背景
        this.renderBackground(ctx, camera);

        // 渲染地形
        this.renderTerrain(ctx, camera);

        // 渲染道具
        this.renderPowerups(ctx, camera);

        // 渲染秘密区域（调试用）
        if (window.game.debugMode) {
            this.renderSecrets(ctx, camera);
        }
    }

    /**
     * 渲染背景
     */
    renderBackground(ctx, camera) {
        if (!this.currentLevel) return;

        // 简单的背景渲染（待替换为实际背景图）
        const bgColors = {
            jungle: '#1a4d1a',
            base: '#2a2a3a',
            waterfall: '#1a3a5a',
            boss: '#3a1a3a'
        };

        const bgColor = bgColors[this.currentLevel.theme] || '#000';

        // 渐变背景
        const gradient = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
        gradient.addColorStop(0, bgColor);
        gradient.addColorStop(1, '#000');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        // 视差背景元素
        this.renderParallaxElements(ctx, camera);
    }

    /**
     * 渲染视差元素
     */
    renderParallaxElements(ctx, camera) {
        const parallaxX = camera.x * 0.3; // 视差系数

        // 简单的视差元素（待替换为实际精灵图）
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';

        // 远景元素
        for (let i = 0; i < 5; i++) {
            const x = (i * 200 - parallaxX) % (ctx.canvas.width + 200);
            const y = 50 + i * 30;
            ctx.fillRect(x, y, 20, 20);
        }
    }

    /**
     * 渲染地形
     */
    renderTerrain(ctx, camera) {
        for (const block of this.terrain) {
            const screenX = block.x - camera.x;
            const screenY = block.y - camera.y;

            // 只渲染可见的地形
            if (screenX + block.width < 0 || screenX > ctx.canvas.width ||
                screenY + block.height < 0 || screenY > ctx.canvas.height) {
                continue;
            }

            // 根据类型渲染不同颜色
            const colors = {
                ground: '#8B4513',
                platform: '#A0522D',
                destructible: '#CD853F',
                building: '#696969',
                waterfall: '#4682B4',
                metal: '#C0C0C0'
            };

            ctx.fillStyle = colors[block.type] || '#8B4513';
            ctx.fillRect(screenX, screenY, block.width, block.height);

            // 可破坏方块的边框
            if (block.destructible) {
                ctx.strokeStyle = '#654321';
                ctx.strokeRect(screenX, screenY, block.width, block.height);
            }

            // 动画效果
            if (block.animated) {
                const pulse = Math.sin(Date.now() * 0.005) * 0.2 + 0.8;
                ctx.globalAlpha = pulse;
                ctx.fillRect(screenX, screenY, block.width, block.height);
                ctx.globalAlpha = 1;
            }
        }
    }

    /**
     * 渲染道具
     */
    renderPowerups(ctx, camera) {
        for (const powerup of this.powerups) {
            powerup.render(ctx, camera);
        }
    }

    /**
     * 渲染秘密区域（调试用）
     */
    renderSecrets(ctx, camera) {
        for (const secret of this.secretAreas) {
            if (secret.triggered) continue;

            const screenX = secret.x - camera.x;
            const screenY = secret.y - camera.y;

            ctx.strokeStyle = '#ffff00';
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(screenX, screenY, secret.width, secret.height);
            ctx.setLineDash([]);

            // 标签
            ctx.fillStyle = '#ffff00';
            ctx.font = '8px monospace';
            ctx.fillText(secret.type, screenX, screenY - 2);
        }
    }

    /**
     * 清除关卡数据
     */
    clearLevel() {
        this.terrain = [];
        this.spawnPoints = [];
        this.powerups = [];
        this.secretAreas = [];
        this.checkpoints = [];
        this.levelEvents = [];
        this.activeEnemies = 0;
    }

    /**
     * 获取关卡信息
     */
    getLevelInfo() {
        if (!this.currentLevel) return null;

        return {
            name: this.currentLevel.name,
            theme: this.currentLevel.theme,
            width: this.currentLevel.width,
            height: this.currentLevel.height,
            currentSegment: this.currentSegment,
            totalSegments: this.currentLevel.segments.length
        };
    }
}

// 全局关卡管理器
window.LevelManager = LevelManager;