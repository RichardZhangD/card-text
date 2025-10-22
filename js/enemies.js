/**
 * 魂斗罗敌人系统
 * 精确还原原版敌人AI和行为模式
 */

class EnemyManager {
    constructor() {
        this.enemies = [];
        this.enemyPool = [];
        this.maxEnemies = 32;

        // 敌人类型定义 - 基于原版魂斗罗
        this.enemyTypes = {
            soldier: {
                name: '普通士兵',
                width: 16,
                height: 24,
                health: 1,
                speed: 1,
                damage: 1,
                score: 100,
                sprite: 'soldier',
                behavior: 'patrol',
                shootInterval: 60,
                bulletSpeed: 3
            },
            sniper: {
                name: '狙击手',
                width: 16,
                height: 24,
                health: 1,
                speed: 0.5,
                damage: 1,
                score: 200,
                sprite: 'sniper',
                behavior: 'stationary',
                shootInterval: 120,
                bulletSpeed: 6,
                accuracy: 0.8
            },
            runner: {
                name: '突击兵',
                width: 16,
                height: 24,
                health: 1,
                speed: 2.5,
                damage: 1,
                score: 150,
                sprite: 'runner',
                behavior: 'charge',
                shootInterval: 0,
                jumpPower: -6
            },
            flyer: {
                name: '飞行兵',
                width: 16,
                height: 16,
                health: 1,
                speed: 1.5,
                damage: 1,
                score: 120,
                sprite: 'flyer',
                behavior: 'fly',
                shootInterval: 90,
                bulletSpeed: 4,
                flyHeight: 50
            },
            turret: {
                name: '炮塔',
                width: 24,
                height: 24,
                health: 3,
                speed: 0,
                damage: 2,
                score: 300,
                sprite: 'turret',
                behavior: 'turret',
                shootInterval: 45,
                bulletSpeed: 5,
                armor: true
            },
            cannon: {
                name: '重炮',
                width: 32,
                height: 32,
                health: 5,
                speed: 0,
                damage: 3,
                score: 500,
                sprite: 'cannon',
                behavior: 'artillery',
                shootInterval: 180,
                bulletSpeed: 4,
                armor: true,
                explosive: true
            }
        };

        // Boss类型
        this.bossTypes = {
            boss1: {
                name: '第一关Boss',
                width: 64,
                height: 64,
                health: 50,
                speed: 1,
                damage: 2,
                score: 10000,
                sprite: 'boss1',
                behavior: 'boss',
                phases: 3,
                shootInterval: 30,
                bulletSpeed: 4
            }
        };

        this.initializeEnemyPool();
    }

    initializeEnemyPool() {
        for (let i = 0; i < this.maxEnemies; i++) {
            this.enemyPool.push(new Enemy(0, 0, 'soldier'));
        }
    }

    /**
     * 生成敌人
     */
    spawnEnemy(x, y, type = 'soldier', spawnData = {}) {
        let enemy = this.enemyPool.find(e => !e.active);
        if (!enemy) {
            enemy = new Enemy(x, y, type);
        } else {
            enemy.reset(x, y, type);
        }

        // 应用生成数据
        if (spawnData.behavior) enemy.behavior = spawnData.behavior;
        if (spawnData.direction) enemy.direction = spawnData.direction;
        if (spawnData.patrolArea) enemy.patrolArea = spawnData.patrolArea;

        this.enemies.push(enemy);
        return enemy;
    }

    /**
     * 生成Boss
     */
    spawnBoss(x, y, type = 'boss1') {
        const boss = new Boss(x, y, type);
        this.enemies.push(boss);
        return boss;
    }

    /**
     * 更新所有敌人
     */
    update() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (!enemy.active) {
                this.enemies.splice(i, 1);
                continue;
            }

            enemy.update();

            // 检查敌人是否死亡
            if (enemy.health <= 0) {
                this.handleEnemyDeath(enemy);
                this.enemies.splice(i, 1);
            }
        }
    }

    /**
     * 处理敌人死亡
     */
    handleEnemyDeath(enemy) {
        // 增加玩家分数
        if (window.game && enemy.lastHitBy) {
            const player = window.game.getPlayer(enemy.lastHitBy);
            if (player) {
                player.addScore(enemy.score);
            }
        }

        // 创建死亡特效
        if (window.game.effects) {
            window.game.effects.createEnemyDeathEffect(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
        }

        // 音效
        if (window.game.audio) {
            window.game.audio.playSound(enemy.isBoss ? 'bossDeath' : 'enemyDeath');
        }

        // 返回对象池
        if (!enemy.isBoss && this.enemyPool.length < this.maxEnemies) {
            this.enemyPool.push(enemy);
        }
    }

    /**
     * 渲染所有敌人
     */
    render(ctx, camera) {
        for (const enemy of this.enemies) {
            enemy.render(ctx, camera);
        }
    }

    /**
     * 清除所有敌人
     */
    clear() {
        for (const enemy of this.enemies) {
            if (!enemy.isBoss && this.enemyPool.length < this.maxEnemies) {
                this.enemyPool.push(enemy);
            }
        }
        this.enemies = [];
    }
}

/**
 * 基础敌人类
 */
class Enemy {
    constructor(x, y, type = 'soldier') {
        this.reset(x, y, type);
    }

    reset(x, y, type) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.type = type;
        this.config = window.game.enemyManager.enemyTypes[type];

        // 基础属性
        this.width = this.config.width;
        this.height = this.config.height;
        this.health = this.config.health;
        this.maxHealth = this.config.health;
        this.speed = this.config.speed;
        this.damage = this.config.damage;
        this.score = this.config.score;

        // 物理属性
        this.vx = 0;
        this.vy = 0;
        this.gravity = 0.5;
        this.onGround = false;

        // AI属性
        this.behavior = this.config.behavior;
        this.direction = -1; // -1 = left, 1 = right
        this.shootTimer = 0;
        this.shootInterval = this.config.shootInterval;
        this.state = 'patrol'; // patrol, attack, hurt, dying

        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 8;

        // 巡逻区域
        this.patrolArea = { start: x - 50, end: x + 50 };
        this.startX = x;

        // 碰撞检测
        this.collisionBox = {
            x: 4,
            y: 2,
            width: this.width - 8,
            height: this.height - 4
        };

        // 状态
        this.isBoss = false;
        this.lastHitBy = null;
        this.invulnerable = false;
        this.invulnerableTime = 0;
        this.stateTimer = 0;

        // 特殊行为
        this.jumpPower = this.config.jumpPower || -6;
        this.flyHeight = this.config.flyHeight || 0;
        this.accuracy = this.config.accuracy || 0.5;
        this.armor = this.config.armor || false;
        this.explosive = this.config.explosive || false;
    }

    update() {
        // 更新无敌时间
        if (this.invulnerable) {
            this.invulnerableTime--;
            if (this.invulnerableTime <= 0) {
                this.invulnerable = false;
            }
        }

        // 更新状态计时器
        this.stateTimer++;

        // 更新AI
        this.updateAI();

        // 更新物理
        this.updatePhysics();

        // 更新动画
        this.updateAnimation();

        // 检查射击
        this.checkShoot();
    }

    updateAI() {
        switch (this.behavior) {
            case 'patrol':
                this.patrolBehavior();
                break;
            case 'stationary':
                this.stationaryBehavior();
                break;
            case 'charge':
                this.chargeBehavior();
                break;
            case 'fly':
                this.flyBehavior();
                break;
            case 'turret':
                this.turretBehavior();
                break;
            case 'artillery':
                this.artilleryBehavior();
                break;
        }
    }

    /**
     * 巡逻行为 - 左右移动
     */
    patrolBehavior() {
        // 简单的左右巡逻
        if (this.x <= this.patrolArea.start) {
            this.direction = 1;
        } else if (this.x >= this.patrolArea.end) {
            this.direction = -1;
        }

        this.vx = this.direction * this.speed;

        // 检测玩家并转向
        if (window.game && window.game.player) {
            const player = window.game.player;
            const distance = Math.abs(player.x - this.x);

            if (distance < 100) {
                this.direction = player.x > this.x ? 1 : -1;
            }
        }
    }

    /**
     * 静止行为 - 原地射击
     */
    stationaryBehavior() {
        // 检测玩家并转向
        if (window.game && window.game.player) {
            const player = window.game.player;
            this.direction = player.x > this.x ? 1 : -1;
        }

        this.vx = 0;
    }

    /**
     * 冲锋行为 - 快速冲向玩家
     */
    chargeBehavior() {
        if (window.game && window.game.player) {
            const player = window.game.player;
            const distance = Math.abs(player.x - this.x);

            if (distance < 150) {
                // 冲锋
                this.direction = player.x > this.x ? 1 : -1;
                this.vx = this.direction * this.speed * 2;

                // 跳跃攻击
                if (this.onGround && Math.random() < 0.02) {
                    this.vy = this.jumpPower;
                }
            } else {
                // 普通巡逻
                this.patrolBehavior();
            }
        }
    }

    /**
     * 飞行行为
     */
    flyBehavior() {
        // 保持飞行高度
        const targetY = this.flyHeight;
        const currentY = window.game.engine.HEIGHT - this.y - this.height;

        if (currentY < targetY - 10) {
            this.vy = this.speed;
        } else if (currentY > targetY + 10) {
            this.vy = -this.speed;
        } else {
            this.vy = 0;
        }

        // 水平移动
        if (window.game && window.game.player) {
            const player = window.game.player;
            this.direction = player.x > this.x ? 1 : -1;
            this.vx = this.direction * this.speed * 0.5;
        }
    }

    /**
     * 炮塔行为
     */
    turretBehavior() {
        // 检测玩家并转向
        if (window.game && window.game.player) {
            const player = window.game.player;
            this.direction = player.x > this.x ? 1 : -1;
        }

        this.vx = 0;
        this.vy = 0;
    }

    /**
     * 重炮行为
     */
    artilleryBehavior() {
        // 检测玩家并计算弹道
        if (window.game && window.game.player) {
            const player = window.game.player;
            this.direction = player.x > this.x ? 1 : -1;

            // 计算抛物线弹道
            const distance = Math.abs(player.x - this.x);
            const height = this.y - player.y;

            // 简单的弹道计算
            this.targetX = player.x;
            this.targetY = player.y;
        }

        this.vx = 0;
        this.vy = 0;
    }

    updatePhysics() {
        // 重力（飞行敌人除外）
        if (this.behavior !== 'fly') {
            if (!this.onGround) {
                this.vy += this.gravity;
                if (this.vy > 8) this.vy = 8;
            }
        }

        // 更新位置
        this.x += this.vx;
        this.y += this.vy;

        // 地面检测
        if (this.behavior !== 'fly' && window.game.collision) {
            const groundCheck = window.game.collision.checkGroundCollision(this);
            if (groundCheck.hit) {
                this.y = groundCheck.y;
                this.vy = 0;
                this.onGround = true;
            } else {
                this.onGround = false;
            }

            // 边界检测
            if (this.x < -50 || this.x > window.game.engine.WIDTH + 50) {
                this.active = false;
            }
        }
    }

    updateAnimation() {
        this.animationTimer++;

        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }

    /**
     * 检查射击
     */
    checkShoot() {
        if (this.shootInterval <= 0) return;

        this.shootTimer++;

        if (this.shootTimer >= this.shootInterval) {
            this.shootTimer = 0;
            this.shoot();
        }
    }

    /**
     * 敌人射击
     */
    shoot() {
        if (!window.game || !window.game.player) return;

        const player = window.game.player;
        const bulletX = this.x + (this.direction > 0 ? this.width : 0);
        const bulletY = this.y + this.height / 2;

        let bulletData = {
            x: bulletX,
            y: bulletY,
            vx: this.direction * this.config.bulletSpeed,
            vy: 0,
            width: 4,
            height: 2,
            damage: this.damage,
            owner: 'enemy',
            type: 'enemyBullet'
        };

        // 特殊武器行为
        switch (this.behavior) {
            case 'artillery':
                // 抛物线弹道
                if (this.targetX !== undefined) {
                    const distance = this.targetX - this.x;
                    const height = this.targetY - this.y;
                    const time = Math.abs(distance) / this.config.bulletSpeed;
                    bulletData.vy = height / time + 0.5 * 0.5 * time; // 重力补偿
                }
                break;

            case 'fly':
                // 瞄准玩家
                const dx = player.x - this.x;
                const dy = player.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance > 0) {
                    bulletData.vx = (dx / distance) * this.config.bulletSpeed;
                    bulletData.vy = (dy / distance) * this.config.bulletSpeed;
                }
                break;
        }

        // 添加随机散布
        if (this.accuracy < 1.0) {
            const spread = (1.0 - this.accuracy) * 0.5;
            bulletData.vy += (Math.random() - 0.5) * spread * this.config.bulletSpeed;
        }

        // 创建子弹
        if (window.game.weapons) {
            window.game.weapons.createEnemyBullet(bulletData);
        }

        // 射击音效
        if (window.game.audio) {
            window.game.audio.playSound('enemyShoot');
        }
    }

    /**
     * 受到伤害
     */
    takeDamage(damage, attacker) {
        if (this.invulnerable || this.health <= 0) return false;

        // 装甲敌人减少伤害
        if (this.armor) {
            damage = Math.max(1, damage - 1);
        }

        this.health -= damage;
        this.lastHitBy = attacker;
        this.invulnerable = true;
        this.invulnerableTime = 10;

        // 受伤效果
        if (window.game.effects) {
            window.game.effects.createHitEffect(this.x + this.width / 2, this.y + this.height / 2);
        }

        return true;
    }

    render(ctx, camera) {
        if (!this.active) return;

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        // 无敌状态闪烁
        if (this.invulnerable && Math.floor(window.game.frameCount / 2) % 2 === 0) {
            return;
        }

        // 简单的矩形渲染（待替换为精灵图）
        ctx.fillStyle = this.getEnemyColor();
        ctx.fillRect(screenX, screenY, this.width, this.height);

        // 渲染碰撞盒（调试用）
        if (window.game.debugMode) {
            ctx.strokeStyle = '#ff0000';
            ctx.strokeRect(
                screenX + this.collisionBox.x,
                screenY + this.collisionBox.y,
                this.collisionBox.width,
                this.collisionBox.height
            );
        }

        // 渲染射击方向指示
        if (this.behavior === 'turret' || this.behavior === 'artillery') {
            ctx.fillStyle = '#ffff00';
            const barrelX = screenX + (this.direction > 0 ? this.width : 0);
            const barrelY = screenY + this.height / 2;
            ctx.fillRect(barrelX - 2, barrelY - 1, 8, 2);
        }
    }

    getEnemyColor() {
        const colors = {
            soldier: '#ff0000',
            sniper: '#800000',
            runner: '#ff6600',
            flyer: '#ffcc00',
            turret: '#666666',
            cannon: '#333333'
        };

        return colors[this.type] || '#ff0000';
    }
}

/**
 * Boss类
 */
class Boss extends Enemy {
    constructor(x, y, type = 'boss1') {
        super(x, y, type);
        this.isBoss = true;
        this.config = window.game.enemyManager.bossTypes[type];

        // 重置Boss属性
        this.width = this.config.width;
        this.height = this.config.height;
        this.health = this.config.health;
        this.maxHealth = this.config.health;
        this.speed = this.config.speed;
        this.phases = this.config.phases;
        this.currentPhase = 1;
        this.phaseThreshold = this.maxHealth / this.phases;

        // Boss特殊状态
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.movePattern = 0;
        this.specialAttacks = [];
        this.minions = [];
        this.barriers = [];

        // 动画
        this.animationFrames = {
            idle: [0, 1],
            attack: [2, 3, 4],
            hurt: [5],
            special: [6, 7, 8]
        };
    }

    update() {
        // 检查阶段转换
        this.checkPhaseTransition();

        // 更新Boss AI
        this.updateBossAI();

        // 更新特殊攻击
        this.updateSpecialAttacks();

        // 更新小兵
        this.updateMinions();

        // 基础更新
        super.update();
    }

    checkPhaseTransition() {
        const newPhase = Math.ceil(this.health / this.phaseThreshold);
        if (newPhase !== this.currentPhase) {
            this.currentPhase = newPhase;
            this.onPhaseTransition();
        }
    }

    onPhaseTransition() {
        // 阶段转换效果
        if (window.game.effects) {
            window.game.effects.createPhaseTransitionEffect(this.x + this.width / 2, this.y + this.height / 2);
        }

        // 增加攻击频率
        this.shootInterval = Math.max(15, this.shootInterval - 10);

        // 特殊能力
        switch (this.currentPhase) {
            case 2:
                // 第二阶段：召唤小兵
                this.summonMinions();
                break;
            case 3:
                // 第三阶段：弹幕攻击
                this.enableBarrageMode();
                break;
        }

        // 音效
        if (window.game.audio) {
            window.game.audio.playSound('bossPhase');
        }
    }

    updateBossAI() {
        // 复杂的Boss行为模式
        this.attackTimer++;

        switch (this.currentPhase) {
            case 1:
                this.phase1Behavior();
                break;
            case 2:
                this.phase2Behavior();
                break;
            case 3:
                this.phase3Behavior();
                break;
        }
    }

    phase1Behavior() {
        // 第一阶段：简单移动和射击
        if (this.attackTimer % 60 === 0) {
            this.barrageAttack(3, 0.2);
        }

        // 左右移动
        if (this.x < 50) this.direction = 1;
        if (this.x > window.game.engine.WIDTH - this.width - 50) this.direction = -1;
        this.vx = this.direction * this.speed;
    }

    phase2Behavior() {
        // 第二阶段：复杂移动模式
        if (this.attackTimer % 40 === 0) {
            this.barrageAttack(5, 0.3);
        }

        if (this.attackTimer % 120 === 0) {
            this.summonMinions();
        }

        // Z字形移动
        const time = this.attackTimer / 60;
        this.vx = Math.sin(time) * this.speed * 2;
        this.vy = Math.cos(time * 0.5) * this.speed;
    }

    phase3Behavior() {
        // 第三阶段：疯狂弹幕
        if (this.attackTimer % 20 === 0) {
            this.barrageAttack(8, 0.5);
        }

        if (this.attackTimer % 80 === 0) {
            this.spiralAttack();
        }

        // 快速移动
        if (this.attackTimer % 180 === 0) {
            this.dashAttack();
        }
    }

    /**
     * 弹幕攻击
     */
    barrageAttack(count, spread) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        for (let i = 0; i < count; i++) {
            const angle = (i - (count - 1) / 2) * spread;
            const vx = Math.cos(angle) * this.config.bulletSpeed;
            const vy = Math.sin(angle) * this.config.bulletSpeed;

            this.createBossBullet(centerX, centerY, vx, vy);
        }
    }

    /**
     * 螺旋攻击
     */
    spiralAttack() {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        const spirals = 3;

        for (let s = 0; s < spirals; s++) {
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2 + (s * Math.PI * 2 / 3) + (this.attackTimer * 0.1);
                const vx = Math.cos(angle) * this.config.bulletSpeed;
                const vy = Math.sin(angle) * this.config.bulletSpeed;

                this.createBossBullet(centerX, centerY, vx, vy);
            }
        }
    }

    /**
     * 冲刺攻击
     */
    dashAttack() {
        if (window.game && window.game.player) {
            const player = window.game.player;
            this.direction = player.x > this.x ? 1 : -1;
            this.vx = this.direction * this.speed * 4;

            // 冲刺特效
            if (window.game.effects) {
                window.game.effects.createDashEffect(this.x + this.width / 2, this.y + this.height / 2);
            }
        }
    }

    /**
     * 召唤小兵
     */
    summonMinions() {
        const minionCount = 3;
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height;

        for (let i = 0; i < minionCount; i++) {
            const offsetX = (i - (minionCount - 1) / 2) * 20;
            const minion = window.game.enemyManager.spawnEnemy(centerX + offsetX, centerY, 'soldier');
            if (minion) {
                minion.behavior = 'charge';
                this.minions.push(minion);
            }
        }
    }

    /**
     * 创建Boss子弹
     */
    createBossBullet(x, y, vx, vy) {
        const bulletData = {
            x: x,
            y: y,
            vx: vx,
            vy: vy,
            width: 6,
            height: 6,
            damage: this.damage,
            owner: 'boss',
            type: 'bossBullet',
            color: '#ff00ff',
            sprite: { color: '#ff00ff', width: 6, height: 6 }
        };

        if (window.game.weapons) {
            window.game.weapons.createEnemyBullet(bulletData);
        }
    }

    updateSpecialAttacks() {
        // 更新特殊攻击计时器
        for (let i = this.specialAttacks.length - 1; i >= 0; i--) {
            const attack = this.specialAttacks[i];
            attack.timer--;

            if (attack.timer <= 0) {
                this.specialAttacks.splice(i, 1);
            }
        }
    }

    updateMinions() {
        // 更新小兵列表
        for (let i = this.minions.length - 1; i >= 0; i--) {
            const minion = this.minions[i];
            if (!minion.active) {
                this.minions.splice(i, 1);
            }
        }
    }

    render(ctx, camera) {
        super.render(ctx, camera);

        // 渲染Boss血条
        this.renderHealthBar(ctx, camera);

        // 渲染阶段指示器
        this.renderPhaseIndicator(ctx, camera);
    }

    renderHealthBar(ctx, camera) {
        const barWidth = 100;
        const barHeight = 8;
        const x = (window.game.engine.WIDTH - barWidth) / 2;
        const y = 20;

        // 背景
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);

        // 血量
        const healthPercent = this.health / this.maxHealth;
        const healthWidth = barWidth * healthPercent;

        // 根据阶段改变颜色
        let healthColor = '#00ff00';
        if (healthPercent < 0.3) healthColor = '#ff0000';
        else if (healthPercent < 0.6) healthColor = '#ffff00';

        ctx.fillStyle = healthColor;
        ctx.fillRect(x, y, healthWidth, barHeight);

        // 边框
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(x, y, barWidth, barHeight);
    }

    renderPhaseIndicator(ctx, camera) {
        const x = window.game.engine.WIDTH / 2;
        const y = 35;

        ctx.fillStyle = '#fff';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`阶段 ${this.currentPhase}/${this.phases}`, x, y);
    }
}

// 全局敌人管理器
window.EnemyManager = EnemyManager;
window.Enemy = Enemy;
window.Boss = Boss;