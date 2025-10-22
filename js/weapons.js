/**
 * 魂斗罗武器系统
 * 精确还原原版武器行为和射击模式
 */

class WeaponSystem {
    constructor() {
        this.bullets = [];
        this.maxBullets = 32; // 同时存在的最大子弹数

        // 武器配置 - 基于原版参数
        this.weaponConfigs = {
            normal: {
                damage: 1,
                speed: 8,
                cooldown: 8,
                bulletCount: 1,
                spread: 0,
                pierce: false,
                name: '普通子弹'
            },
            machinegun: {
                damage: 1,
                speed: 10,
                cooldown: 4,
                bulletCount: 1,
                spread: 0,
                pierce: false,
                name: '机关枪'
            },
            laser: {
                damage: 2,
                speed: 12,
                cooldown: 20,
                bulletCount: 1,
                spread: 0,
                pierce: true,
                name: '激光枪'
            },
            fireball: {
                damage: 3,
                speed: 6,
                cooldown: 15,
                bulletCount: 1,
                spread: 0,
                pierce: false,
                explosive: true,
                name: '火球枪'
            },
            spread: {
                damage: 1,
                speed: 8,
                cooldown: 6,
                bulletCount: 5,
                spread: 0.5, // 扇形角度
                pierce: false,
                name: '散弹枪'
            }
        };

        // 子弹对象池 - 优化性能
        this.bulletPool = [];
        this.initializeBulletPool();

        // 武器升级系统
        this.powerUpLevels = {
            normal: 1,
            machinegun: 1,
            laser: 1,
            fireball: 1,
            spread: 1
        };

        this.maxPowerLevel = 3;
    }

    initializeBulletPool() {
        for (let i = 0; i < this.maxBullets; i++) {
            this.bulletPool.push(this.createBullet());
        }
    }

    createBullet() {
        return {
            active: false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            width: 4,
            height: 2,
            damage: 1,
            speed: 8,
            owner: null, // 'player1' or 'player2'
            weaponType: 'normal',
            pierce: false,
            lifetime: 0,
            maxLifetime: 180, // 3秒
            sprite: null,
            animation: 0,
            trail: [], // 弹道轨迹
            hitEffect: null
        };
    }

    /**
     * 发射子弹 - 支持多种武器类型
     */
    fireBullet(owner, x, y, direction, weaponType = 'normal', level = 1) {
        const config = this.weaponConfigs[weaponType];
        if (!config) return;

        const bullets = [];

        // 根据武器类型生成不同的子弹模式
        switch (weaponType) {
            case 'normal':
            case 'machinegun':
            case 'laser':
                bullets.push(this.spawnBullet(owner, x, y, direction * config.speed, 0, weaponType, config));
                break;

            case 'spread':
                // 扇形射击
                for (let i = 0; i < config.bulletCount; i++) {
                    const angle = (i - (config.bulletCount - 1) / 2) * config.spread;
                    const vx = direction * config.speed * Math.cos(angle);
                    const vy = config.speed * Math.sin(angle);
                    bullets.push(this.spawnBullet(owner, x, y, vx, vy, weaponType, config));
                }
                break;

            case 'fireball':
                // 火球武器 - 可以升级
                const fireballCount = level;
                for (let i = 0; i < fireballCount; i++) {
                    const offsetY = (i - (fireballCount - 1) / 2) * 4;
                    bullets.push(this.spawnBullet(owner, x, y + offsetY, direction * config.speed, 0, weaponType, config));
                }
                break;
        }

        return bullets;
    }

    /**
     * 生成单个子弹
     */
    spawnBullet(owner, x, y, vx, vy, weaponType, config) {
        // 从对象池获取子弹
        let bullet = this.bulletPool.find(b => !b.active);
        if (!bullet) {
            // 如果没有可用子弹，复用最旧的活跃子弹
            const activeBullets = this.bullets.filter(b => b.active);
            if (activeBullets.length > 0) {
                bullet = activeBullets[0];
                this.deactivateBullet(bullet);
            } else {
                bullet = this.createBullet();
            }
        }

        // 配置子弹属性
        bullet.active = true;
        bullet.x = x;
        bullet.y = y;
        bullet.vx = vx;
        bullet.vy = vy;
        bullet.owner = owner;
        bullet.weaponType = weaponType;
        bullet.damage = config.damage;
        bullet.pierce = config.pierce || false;
        bullet.lifetime = 0;
        bullet.maxLifetime = 180; // 3秒
        bullet.sprite = this.getBulletSprite(weaponType);
        bullet.animation = 0;
        bullet.trail = [];

        // 根据武器类型调整子弹尺寸
        switch (weaponType) {
            case 'laser':
                bullet.width = 16;
                bullet.height = 2;
                break;
            case 'fireball':
                bullet.width = 8;
                bullet.height = 8;
                break;
            default:
                bullet.width = 4;
                bullet.height = 2;
        }

        this.bullets.push(bullet);
        return bullet;
    }

    /**
     * 更新所有子弹
     */
    update() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            if (!bullet.active) {
                this.bullets.splice(i, 1);
                continue;
            }

            this.updateBullet(bullet);

            // 检查子弹是否超出生命周期
            if (bullet.lifetime >= bullet.maxLifetime) {
                this.deactivateBullet(bullet);
                this.bullets.splice(i, 1);
            }
        }
    }

    /**
     * 更新单个子弹
     */
    updateBullet(bullet) {
        // 记录轨迹
        if (bullet.trail.length > 0) {
            const lastPos = bullet.trail[bullet.trail.length - 1];
            if (Math.abs(lastPos.x - bullet.x) > 2 || Math.abs(lastPos.y - bullet.y) > 2) {
                bullet.trail.push({ x: bullet.x, y: bullet.y });
            }
        } else {
            bullet.trail.push({ x: bullet.x, y: bullet.y });
        }

        // 限制轨迹长度
        if (bullet.trail.length > 8) {
            bullet.trail.shift();
        }

        // 更新位置
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        // 特殊武器行为
        switch (bullet.weaponType) {
            case 'fireball':
                // 火球有轻微的抛物线轨迹
                bullet.vy += 0.1;
                bullet.animation = (bullet.animation + 1) % 4;
                break;

            case 'laser':
                // 激光有轻微的发散效果
                if (Math.random() < 0.1) {
                    bullet.vy += (Math.random() - 0.5) * 0.2;
                }
                break;
        }

        bullet.lifetime++;

        // 边界检查
        this.checkBulletBounds(bullet);
    }

    /**
     * 检查子弹边界
     */
    checkBulletBounds(bullet) {
        const bounds = {
            left: -32,
            right: window.game ? window.game.engine.WIDTH + 32 : 288,
            top: -32,
            bottom: window.game ? window.game.engine.HEIGHT + 32 : 256
        };

        if (bullet.x < bounds.left || bullet.x > bounds.right ||
            bullet.y < bounds.top || bullet.y > bounds.bottom) {
            this.deactivateBullet(bullet);
        }
    }

    /**
     * 子弹碰撞检测
     */
    checkCollisions(entities) {
        const hitBullets = [];

        for (const bullet of this.bullets) {
            if (!bullet.active) continue;

            for (const entity of entities) {
                if (this.checkBulletEntityCollision(bullet, entity)) {
                    hitBullets.push({ bullet, entity });

                    // 处理碰撞效果
                    this.handleBulletHit(bullet, entity);

                    // 如果子弹不穿透，则销毁
                    if (!bullet.pierce) {
                        this.deactivateBullet(bullet);
                        break;
                    }
                }
            }
        }

        return hitBullets;
    }

    /**
     * 检查子弹与实体的碰撞
     */
    checkBulletEntityCollision(bullet, entity) {
        return bullet.x < entity.x + entity.width &&
               bullet.x + bullet.width > entity.x &&
               bullet.y < entity.y + entity.height &&
               bullet.y + bullet.height > entity.y;
    }

    /**
     * 处理子弹击中效果
     */
    handleBulletHit(bullet, entity) {
        // 创建击中特效
        if (window.game.effects) {
            window.game.effects.createHitEffect(
                bullet.x + bullet.width / 2,
                bullet.y + bullet.height / 2,
                bullet.weaponType
            );
        }

        // 造成伤害
        if (entity.takeDamage) {
            entity.takeDamage(bullet.damage, bullet.owner);
        }

        // 武器特殊效果
        switch (bullet.weaponType) {
            case 'fireball':
                // 火球爆炸效果
                if (window.game.effects) {
                    window.game.effects.createExplosion(
                        bullet.x + bullet.width / 2,
                        bullet.y + bullet.height / 2,
                        16, // 爆炸半径
                        '#ff6600'
                    );
                }
                break;

            case 'laser':
                // 激光穿透效果
                break;
        }
    }

    /**
     * 停用子弹
     */
    deactivateBullet(bullet) {
        bullet.active = false;
        bullet.trail = [];

        // 从活跃列表中移除
        const index = this.bullets.indexOf(bullet);
        if (index > -1) {
            this.bullets.splice(index, 1);
        }

        // 返回对象池
        if (this.bulletPool.length < this.maxBullets) {
            this.bulletPool.push(bullet);
        }
    }

    /**
     * 获取子弹精灵
     */
    getBulletSprite(weaponType) {
        // 简化的精灵定义（待替换为实际精灵图）
        const sprites = {
            normal: { color: '#ffff00', width: 4, height: 2 },
            machinegun: { color: '#ffcc00', width: 4, height: 2 },
            laser: { color: '#00ffff', width: 16, height: 2 },
            fireball: { color: '#ff6600', width: 8, height: 8 },
            spread: { color: '#ffaa00', width: 4, height: 2 }
        };

        return sprites[weaponType] || sprites.normal;
    }

    /**
     * 渲染所有子弹
     */
    render(ctx, camera) {
        for (const bullet of this.bullets) {
            if (!bullet.active) continue;

            const screenX = bullet.x - camera.x;
            const screenY = bullet.y - camera.y;

            // 渲染轨迹
            this.renderBulletTrail(ctx, bullet, camera);

            // 渲染子弹
            this.renderBullet(ctx, bullet, screenX, screenY);
        }
    }

    /**
     * 渲染子弹轨迹
     */
    renderBulletTrail(ctx, bullet, camera) {
        if (bullet.trail.length < 2) return;

        ctx.save();
        ctx.globalAlpha = 0.5;

        for (let i = 1; i < bullet.trail.length; i++) {
            const alpha = i / bullet.trail.length;
            const prev = bullet.trail[i - 1];
            const curr = bullet.trail[i];

            ctx.globalAlpha = alpha * 0.5;
            ctx.fillStyle = this.getBulletSprite(bullet.weaponType).color;
            ctx.fillRect(
                prev.x - camera.x,
                prev.y - camera.y,
                2, 2
            );
        }

        ctx.restore();
    }

    /**
     * 渲染单个子弹
     */
    renderBullet(ctx, bullet, x, y) {
        const sprite = bullet.sprite;

        // 简单的矩形渲染（待替换为精灵图）
        ctx.fillStyle = sprite.color;

        // 特殊动画效果
        switch (bullet.weaponType) {
            case 'fireball':
                // 火球闪烁效果
                const pulse = Math.sin(bullet.animation * 0.5) * 0.2 + 1;
                const size = sprite.width * pulse;
                ctx.fillRect(x - (size - sprite.width) / 2, y - (size - sprite.height) / 2, size, size);
                break;

            case 'laser':
                // 激光发光效果
                ctx.shadowColor = sprite.color;
                ctx.shadowBlur = 4;
                ctx.fillRect(x, y, sprite.width, sprite.height);
                ctx.shadowBlur = 0;
                break;

            default:
                ctx.fillRect(x, y, sprite.width, sprite.height);
        }

        // 调试用：渲染碰撞盒
        if (window.game.debugMode) {
            ctx.strokeStyle = '#ff0000';
            ctx.strokeRect(x, y, bullet.width, bullet.height);
        }
    }

    /**
     * 清除所有子弹
     */
    clear() {
        for (const bullet of this.bullets) {
            this.deactivateBullet(bullet);
        }
        this.bullets = [];
    }

    /**
     * 获取武器配置
     */
    getWeaponConfig(weaponType) {
        return this.weaponConfigs[weaponType];
    }

    /**
     * 获取所有活跃子弹
     */
    getActiveBullets() {
        return this.bullets.filter(bullet => bullet.active);
    }

    /**
     * 统计信息
     */
    getStats() {
        return {
            activeBullets: this.bullets.length,
            poolSize: this.bulletPool.length,
            weaponTypes: Object.keys(this.weaponConfigs).length
        };
    }
}

// 武器道具类
class PowerUp {
    constructor(x, y, type = 'random') {
        this.x = x;
        this.y = y;
        this.width = 16;
        this.height = 16;
        this.type = type === 'random' ? this.getRandomWeapon() : type;
        this.animation = 0;
        this.collected = false;
        this.bobOffset = Math.random() * Math.PI * 2;
        this.sprite = this.getSprite();
    }

    getRandomWeapon() {
        const weapons = ['machinegun', 'laser', 'fireball', 'spread'];
        return weapons[Math.floor(Math.random() * weapons.length)];
    }

    getSprite() {
        // 简化的精灵定义
        const sprites = {
            machinegun: { color: '#ffff00', symbol: 'M' },
            laser: { color: '#00ffff', symbol: 'L' },
            fireball: { color: '#ff6600', symbol: 'F' },
            spread: { color: '#ffaa00', symbol: 'S' }
        };

        return sprites[this.type] || sprites.machinegun;
    }

    update() {
        if (this.collected) return;

        this.animation++;

        // 上下浮动效果
        const bob = Math.sin(this.animation * 0.1 + this.bobOffset) * 2;
        this.y += bob * 0.1;

        // 旋转效果
        this.rotation = (this.animation * 0.05) % (Math.PI * 2);
    }

    collect(player) {
        if (this.collected) return false;

        this.collected = true;

        // 升级玩家武器
        if (player.upgradeWeapon) {
            player.upgradeWeapon(this.type);
        }

        // 收集特效
        if (window.game.effects) {
            window.game.effects.createPowerUpEffect(this.x + this.width / 2, this.y + this.height / 2);
        }

        // 音效
        if (window.game.audio) {
            window.game.audio.playSound('powerup');
        }

        return true;
    }

    render(ctx, camera) {
        if (this.collected) return;

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        ctx.save();
        ctx.translate(screenX + this.width / 2, screenY + this.height / 2);
        ctx.rotate(this.rotation);

        // 简单的矩形渲染
        ctx.fillStyle = this.sprite.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

        // 符号
        ctx.fillStyle = '#000';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.sprite.symbol, 0, 4);

        ctx.restore();

        // 发光效果
        const glowIntensity = Math.sin(this.animation * 0.2) * 0.5 + 0.5;
        ctx.shadowColor = this.sprite.color;
        ctx.shadowBlur = glowIntensity * 8;
        ctx.fillRect(screenX, screenY, this.width, this.height);
        ctx.shadowBlur = 0;
    }
}

// 全局武器系统
window.WeaponSystem = WeaponSystem;
window.PowerUp = PowerUp;