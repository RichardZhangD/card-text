/**
 * 魂斗罗玩家系统
 * 精确还原原版角色控制手感和物理参数
 */

class Player {
    constructor(id, x, y) {
        this.id = id; // 'player1' or 'player2'
        this.x = x;
        this.y = y;
        this.width = 16;
        this.height = 24;

        // 物理属性 - 精确还原原版参数
        this.vx = 0;
        this.vy = 0;
        this.speed = 2;        // 水平移动速度
        this.jumpPower = -8;   // 跳跃初速度
        this.gravity = 0.5;    // 重力
        this.maxFallSpeed = 8;

        // 状态管理
        this.state = 'idle';   // idle, running, jumping, falling, crouching, dying
        this.facing = 1;       // 1 = right, -1 = left
        this.onGround = false;
        this.invulnerable = false;
        this.invulnerableTime = 0;

        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 8; // 动画帧间隔

        // 武器系统
        this.weapon = 'normal'; // normal, machinegun, laser, fireball, spread
        this.bulletLevel = 1;   // 武器等级
        this.shootCooldown = 0;
        this.shootTimer = 0;

        // 生命与分数
        this.lives = 3;
        this.score = 0;
        this.respawnTimer = 0;

        // 碰撞检测
        this.collisionBox = {
            x: 4,
            y: 2,
            width: 8,
            height: 20
        };

        // 状态历史 - 用于精确的回放系统
        this.stateHistory = [];
        this.maxHistoryLength = 60 * 5; // 5秒历史

        this.initAnimations();
    }

    initAnimations() {
        // 动画帧定义 - 基于原版精灵表
        this.animations = {
            idle: { frames: [0], loop: false },
            running: { frames: [1, 2, 3, 4], loop: true },
            jumping: { frames: [5], loop: false },
            falling: { frames: [6], loop: false },
            crouching: { frames: [7], loop: false },
            shooting: { frames: [8], loop: false },
            dying: { frames: [9, 10, 11], loop: false, speed: 4 },
            spawning: { frames: [12], loop: false }
        };
    }

    /**
     * 玩家更新 - 每帧调用
     */
    update(dt) {
        if (this.state === 'dying') {
            this.updateDying(dt);
            return;
        }

        if (this.respawnTimer > 0) {
            this.respawnTimer -= dt;
            return;
        }

        // 更新无敌时间
        if (this.invulnerable) {
            this.invulnerableTime -= dt;
            if (this.invulnerableTime <= 0) {
                this.invulnerable = false;
            }
        }

        // 更新射击冷却
        if (this.shootCooldown > 0) {
            this.shootCooldown--;
        }

        // 获取输入
        const input = window.game.input.getPlayerInput(this.id);

        // 处理输入
        this.handleInput(input);

        // 更新物理
        this.updatePhysics();

        // 更新动画
        this.updateAnimation();

        // 记录状态历史
        this.recordState();

        // 边界检查
        this.checkBounds();
    }

    /**
     * 输入处理 - 精确还原原版手感
     */
    handleInput(input) {
        if (this.state === 'dying') return;

        // 水平移动
        if (input.left) {
            this.vx = -this.speed;
            this.facing = -1;
            if (this.onGround) {
                this.state = 'running';
            }
        } else if (input.right) {
            this.vx = this.speed;
            this.facing = 1;
            if (this.onGround) {
                this.state = 'running';
            }
        } else {
            this.vx = 0;
            if (this.onGround) {
                this.state = 'idle';
            }
        }

        // 下蹲
        if (input.down && this.onGround) {
            this.state = 'crouching';
            this.height = 16; // 下蹲时高度减小
        } else if (this.onGround) {
            this.height = 24; // 恢复正常高度
        }

        // 跳跃 - 带有输入缓冲
        if (input.jumpJustPressed && this.onGround) {
            this.vy = this.jumpPower;
            this.state = 'jumping';
            this.onGround = false;

            // 跳跃音效
            if (window.game.audio) {
                window.game.audio.playSound('jump');
            }
        }

        // 射击
        if (input.shoot && this.shootCooldown === 0) {
            this.shoot();
        }

        // 空中状态
        if (!this.onGround) {
            if (this.vy < 0) {
                this.state = 'jumping';
            } else {
                this.state = 'falling';
            }
        }
    }

    /**
     * 物理更新 - 精确的重力和碰撞
     */
    updatePhysics() {
        // 重力
        if (!this.onGround) {
            this.vy += this.gravity;
            if (this.vy > this.maxFallSpeed) {
                this.vy = this.maxFallSpeed;
            }
        }

        // 水平移动
        this.x += this.vx;

        // 垂直移动
        this.y += this.vy;

        // 地面检测 - 使用AABB碰撞检测
        this.onGround = false;
        if (window.game && window.game.collision) {
            const groundCheck = window.game.collision.checkGroundCollision(this);
            if (groundCheck.hit) {
                this.y = groundCheck.y;
                this.vy = 0;
                this.onGround = true;
                if (this.state === 'falling') {
                    this.state = 'idle';
                }
            }

            // 天花板检测
            const ceilingCheck = window.game.collision.checkCeilingCollision(this);
            if (ceilingCheck.hit) {
                this.y = ceilingCheck.y;
                this.vy = 0;
            }

            // 墙壁碰撞
            const wallCheck = window.game.collision.checkWallCollision(this);
            if (wallCheck.hit) {
                this.x = wallCheck.x;
                this.vx = 0;
            }
        }
    }

    /**
     * 射击系统 - 支持多种武器
     */
    shoot() {
        if (this.shootCooldown > 0) return;

        const bulletX = this.x + (this.facing > 0 ? this.width : 0);
        const bulletY = this.y + this.height / 2;

        // 根据武器类型创建不同的子弹
        let bullets = [];
        switch (this.weapon) {
            case 'normal':
                bullets.push(this.createBullet(bulletX, bulletY, this.facing * 8, 0));
                break;

            case 'machinegun':
                bullets.push(this.createBullet(bulletX, bulletY, this.facing * 10, 0));
                break;

            case 'spread':
                // 扇形射击
                for (let i = -1; i <= 1; i++) {
                    const angle = i * 0.3;
                    const speed = 8;
                    const vx = this.facing * speed * Math.cos(angle);
                    const vy = speed * Math.sin(angle);
                    bullets.push(this.createBullet(bulletX, bulletY, vx, vy));
                }
                break;

            case 'laser':
                // 激光武器
                bullets.push(this.createLaser(bulletX, bulletY, this.facing));
                break;

            case 'fireball':
                // 火球武器
                bullets.push(this.createFireball(bulletX, bulletY, this.facing));
                break;
        }

        // 添加子弹到游戏
        bullets.forEach(bullet => {
            if (window.game) {
                window.game.addBullet(bullet);
            }
        });

        // 设置射击冷却
        this.shootCooldown = this.getShootCooldown();

        // 射击音效
        if (window.game.audio) {
            window.game.audio.playSound('shoot');
        }
    }

    createBullet(x, y, vx, vy) {
        return {
            x: x,
            y: y,
            vx: vx,
            vy: vy,
            width: 4,
            height: 2,
            damage: 1,
            owner: this.id,
            type: 'bullet',
            sprite: this.getBulletSprite()
        };
    }

    createLaser(x, y, direction) {
        return {
            x: x,
            y: y,
            vx: direction * 12,
            vy: 0,
            width: 16,
            height: 2,
            damage: 2,
            owner: this.id,
            type: 'laser',
            sprite: this.getLaserSprite()
        };
    }

    createFireball(x, y, direction) {
        return {
            x: x,
            y: y,
            vx: direction * 6,
            vy: 0,
            width: 8,
            height: 8,
            damage: 3,
            owner: this.id,
            type: 'fireball',
            sprite: this.getFireballSprite(),
            animation: 0
        };
    }

    getShootCooldown() {
        switch (this.weapon) {
            case 'machinegun': return 4;
            case 'spread': return 6;
            case 'laser': return 20;
            case 'fireball': return 15;
            default: return 8;
        }
    }

    /**
     * 动画更新
     */
    updateAnimation() {
        this.animationTimer++;

        const currentAnim = this.animations[this.state];
        if (!currentAnim) return;

        const animSpeed = currentAnim.speed || this.animationSpeed;

        if (this.animationTimer >= animSpeed) {
            this.animationTimer = 0;
            this.animationFrame++;

            if (this.animationFrame >= currentAnim.frames.length) {
                if (currentAnim.loop) {
                    this.animationFrame = 0;
                } else {
                    this.animationFrame = currentAnim.frames.length - 1;

                    // 处理一次性动画结束
                    if (this.state === 'dying') {
                        this.onDeathComplete();
                    }
                }
            }
        }
    }

    /**
     * 死亡处理
     */
    die() {
        if (this.invulnerable || this.state === 'dying') return;

        this.state = 'dying';
        this.animationFrame = 0;
        this.animationTimer = 0;

        this.lives--;

        // 死亡音效
        if (window.game.audio) {
            window.game.audio.playSound('playerDeath');
        }

        // 创建死亡特效
        if (window.game.effects) {
            window.game.effects.createPlayerDeathEffect(this.x + this.width / 2, this.y + this.height / 2);
        }
    }

    updateDying(dt) {
        // 死亡动画更新
        this.updateAnimation();
    }

    onDeathComplete() {
        if (this.lives <= 0) {
            // 游戏结束
            if (window.game) {
                window.game.gameOver();
            }
        } else {
            // 重生
            this.respawn();
        }
    }

    respawn() {
        this.respawnTimer = 120; // 2秒重生时间
        this.state = 'spawning';
        this.invulnerable = true;
        this.invulnerableTime = 180; // 3秒无敌时间

        // 重置位置
        this.x = this.startX || 50;
        this.y = this.startY || 100;
        this.vx = 0;
        this.vy = 0;

        // 重置武器
        this.weapon = 'normal';
        this.bulletLevel = 1;
    }

    /**
     * 碰撞检测
     */
    checkCollisions() {
        if (this.invulnerable || this.state === 'dying') return;

        // 与敌人碰撞
        if (window.game.enemies) {
            for (const enemy of window.game.enemies) {
                if (this.intersects(enemy)) {
                    this.die();
                    return;
                }
            }
        }

        // 与敌人子弹碰撞
        if (window.game.bullets) {
            for (const bullet of window.game.bullets) {
                if (bullet.owner !== this.id && this.intersects(bullet)) {
                    this.die();
                    return;
                }
            }
        }
    }

    /**
     * 矩形相交检测
     */
    intersects(other) {
        return this.x < other.x + other.width &&
               this.x + this.width > other.x &&
               this.y < other.y + other.height &&
               this.y + this.height > other.y;
    }

    /**
     * 边界检查
     */
    checkBounds() {
        // 水平边界
        if (this.x < 0) {
            this.x = 0;
            this.vx = 0;
        }

        // 垂直边界 - 掉落死亡
        if (this.y > 300) {
            this.die();
        }
    }

    /**
     * 记录状态历史
     */
    recordState() {
        if (this.stateHistory.length >= this.maxHistoryLength) {
            this.stateHistory.shift();
        }

        this.stateHistory.push({
            frame: window.game.frameCount,
            x: this.x,
            y: this.y,
            vx: this.vx,
            vy: this.vy,
            state: this.state,
            facing: this.facing
        });
    }

    /**
     * 渲染玩家
     */
    render(ctx, camera) {
        if (this.state === 'dying') {
            this.renderDying(ctx, camera);
            return;
        }

        if (this.respawnTimer > 0) return;

        // 无敌状态闪烁效果
        if (this.invulnerable && Math.floor(window.game.frameCount / 4) % 2 === 0) {
            return; // 跳过渲染，实现闪烁
        }

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        // 简单的矩形渲染（待替换为精灵图）
        ctx.fillStyle = this.id === 'player1' ? '#00ff00' : '#0080ff';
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
    }

    renderDying(ctx, camera) {
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        // 死亡动画 - 简单的颜色变化
        const alpha = 1 - (this.animationFrame / this.animations.dying.frames.length);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(screenX, screenY, this.width, this.height);
        ctx.globalAlpha = 1;
    }

    /**
     * 获取精灵（待实现）
     */
    getBulletSprite() {
        return { x: 0, y: 0, width: 4, height: 2 };
    }

    getLaserSprite() {
        return { x: 0, y: 0, width: 16, height: 2 };
    }

    getFireballSprite() {
        return { x: 0, y: 0, width: 8, height: 8 };
    }

    /**
     * 升级武器
     */
    upgradeWeapon(weaponType) {
        this.weapon = weaponType;
        this.bulletLevel = 1;

        // 升级音效
        if (window.game.audio) {
            window.game.audio.playSound('powerup');
        }
    }

    /**
     * 增加分数
     */
    addScore(points) {
        this.score += points;

        // 分数奖励生命
        if (this.score > 0 && this.score % 50000 === 0) {
            this.lives++;
            if (window.game.audio) {
                window.game.audio.playSound('1up');
            }
        }
    }

    /**
     * 重置玩家状态
     */
    reset() {
        this.state = 'idle';
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.invulnerable = false;
        this.weapon = 'normal';
        this.bulletLevel = 1;
        this.shootCooldown = 0;
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.stateHistory = [];
    }
}

// 全局玩家类
window.Player = Player;