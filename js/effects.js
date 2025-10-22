/**
 * 魂斗罗特效系统
 * 像素级精确的视觉效果和动画
 */

class EffectsManager {
    constructor() {
        this.particles = [];
        this.animations = [];
        this.screenEffects = [];

        // 粒子池 - 优化性能
        this.particlePools = {
            explosion: [],
            bulletHit: [],
            muzzleFlash: [],
            blockDestroy: [],
            powerup: [],
            playerDeath: [],
            enemyDeath: []
        };

        this.maxParticles = 200;
        this.initializeParticlePools();

        // 震动效果
        this.screenShake = {
            intensity: 0,
            duration: 0,
            decay: 0.95
        };

        // 闪烁效果
        this.screenFlash = {
            intensity: 0,
            duration: 0,
            color: '#ffffff'
        };

        // 调色板效果
        this.paletteShift = {
            active: false,
            hue: 0,
            saturation: 1,
            brightness: 1
        };
    }

    initializeParticlePools() {
        for (const [type, pool] of Object.entries(this.particlePools)) {
            const count = this.getParticleCountForType(type);
            for (let i = 0; i < count; i++) {
                pool.push(this.createParticle(type));
            }
        }
    }

    getParticleCountForType(type) {
        const counts = {
            explosion: 50,
            bulletHit: 20,
            muzzleFlash: 10,
            blockDestroy: 15,
            powerup: 25,
            playerDeath: 30,
            enemyDeath: 20
        };
        return counts[type] || 20;
    }

    createParticle(type) {
        return {
            active: false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            life: 0,
            maxLife: 0,
            size: 0,
            color: '#ffffff',
            type: type,
            gravity: 0,
            friction: 1,
            rotation: 0,
            rotationSpeed: 0,
            trail: [],
            glow: false
        };
    }

    /**
     * 从对象池获取粒子
     */
    getParticleFromPool(type) {
        const pool = this.particlePools[type];
        if (!pool) return null;

        let particle = pool.find(p => !p.active);
        if (!particle) {
            particle = this.createParticle(type);
            pool.push(particle);
        }

        return particle;
    }

    /**
     * 创建爆炸效果
     */
    createExplosion(x, y, size = 16, color = '#ff6600', intensity = 1) {
        const particleCount = Math.floor(8 * size * intensity);

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('explosion');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = (2 + Math.random() * 4) * intensity;

            particle.active = true;
            particle.x = x + (Math.random() - 0.5) * size;
            particle.y = y + (Math.random() - 0.5) * size;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 20 + Math.random() * 20;
            particle.size = 2 + Math.random() * 3;
            particle.color = this.getExplosionColor(color, i / particleCount);
            particle.gravity = 0.2;
            particle.friction = 0.98;
            particle.glow = true;

            this.particles.push(particle);
        }

        // 屏幕震动
        this.addScreenShake(size / 4, 10);

        // 音效
        if (window.game.audio) {
            window.game.audio.playSound('explosion');
        }
    }

    /**
     * 创建子弹击中效果
     */
    createHitEffect(x, y, weaponType = 'normal') {
        const colors = {
            normal: '#ffff00',
            machinegun: '#ffcc00',
            laser: '#00ffff',
            fireball: '#ff6600',
            spread: '#ffaa00'
        };

        const color = colors[weaponType] || colors.normal;
        const particleCount = 6;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('bulletHit');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 1 + Math.random() * 2;

            particle.active = true;
            particle.x = x;
            particle.y = y;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 10 + Math.random() * 10;
            particle.size = 1 + Math.random() * 2;
            particle.color = color;
            particle.gravity = 0.1;
            particle.friction = 0.95;

            this.particles.push(particle);
        }
    }

    /**
     * 创建枪口火焰效果
     */
    createMuzzleFlash(x, y, direction = 1, weaponType = 'normal') {
        const colors = {
            normal: '#ffff88',
            machinegun: '#ffaa44',
            laser: '#88ffff',
            fireball: '#ff8844',
            spread: '#ffaa44'
        };

        const color = colors[weaponType] || colors.normal;
        const flashCount = 3;

        for (let i = 0; i < flashCount; i++) {
            const particle = this.getParticleFromPool('muzzleFlash');
            if (!particle) continue;

            particle.active = true;
            particle.x = x + direction * (i * 2);
            particle.y = y + (Math.random() - 0.5) * 4;
            particle.vx = direction * (2 - i);
            particle.vy = (Math.random() - 0.5) * 2;
            particle.life = 0;
            particle.maxLife = 3 + Math.random() * 3;
            particle.size = 2 + Math.random() * 2;
            particle.color = color;
            particle.gravity = 0;
            particle.friction = 0.9;
            particle.glow = true;

            this.particles.push(particle);
        }
    }

    /**
     * 创建方块破坏效果
     */
    createBlockDestroyEffect(x, y) {
        const particleCount = 8;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('blockDestroy');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 1 + Math.random() * 3;

            particle.active = true;
            particle.x = x + (Math.random() - 0.5) * 8;
            particle.y = y + (Math.random() - 0.5) * 8;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed - 1;
            particle.life = 0;
            particle.maxLife = 15 + Math.random() * 15;
            particle.size = 1 + Math.random() * 2;
            particle.color = '#8B4513';
            particle.gravity = 0.3;
            particle.friction = 0.95;

            this.particles.push(particle);
        }
    }

    /**
     * 创建道具获得效果
     */
    createPowerUpEffect(x, y) {
        const colors = ['#ffff00', '#00ffff', '#ff6600', '#ffaa00'];
        const particleCount = 12;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('powerup');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 3;

            particle.active = true;
            particle.x = x;
            particle.y = y;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 30 + Math.random() * 20;
            particle.size = 2 + Math.random() * 3;
            particle.color = colors[Math.floor(Math.random() * colors.length)];
            particle.gravity = -0.1;
            particle.friction = 0.98;
            particle.glow = true;

            this.particles.push(particle);
        }

        // 屏幕闪烁
        this.addScreenFlash('#ffff00', 10);
    }

    /**
     * 创建玩家死亡效果
     */
    createPlayerDeathEffect(x, y) {
        const particleCount = 20;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('playerDeath');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 3 + Math.random() * 4;

            particle.active = true;
            particle.x = x + (Math.random() - 0.5) * 8;
            particle.y = y + (Math.random() - 0.5) * 8;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 40 + Math.random() * 20;
            particle.size = 3 + Math.random() * 4;
            particle.color = '#ff0000';
            particle.gravity = 0.2;
            particle.friction = 0.96;
            particle.glow = true;

            this.particles.push(particle);
        }

        // 大爆炸效果
        this.createExplosion(x, y, 24, '#ff0000', 1.5);

        // 强烈屏幕震动
        this.addScreenShake(10, 20);
    }

    /**
     * 创建敌人死亡效果
     */
    createEnemyDeathEffect(x, y) {
        const particleCount = 10;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('enemyDeath');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 2;

            particle.active = true;
            particle.x = x + (Math.random() - 0.5) * 4;
            particle.y = y + (Math.random() - 0.5) * 4;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 20 + Math.random() * 15;
            particle.size = 1 + Math.random() * 2;
            particle.color = '#ff6600';
            particle.gravity = 0.1;
            particle.friction = 0.94;

            this.particles.push(particle);
        }
    }

    /**
     * 创建秘密区域触发效果
     */
    createSecretEffect(x, y) {
        const particleCount = 8;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('powerup');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 1 + Math.random() * 2;

            particle.active = true;
            particle.x = x;
            particle.y = y;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 25 + Math.random() * 15;
            particle.size = 1 + Math.random() * 2;
            particle.color = '#00ff00';
            particle.gravity = -0.05;
            particle.friction = 0.97;
            particle.glow = true;

            this.particles.push(particle);
        }

        // 屏幕闪烁
        this.addScreenFlash('#00ff00', 8);
    }

    /**
     * 创建Boss阶段转换效果
     */
    createPhaseTransitionEffect(x, y) {
        const particleCount = 16;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('powerup');
            if (!particle) continue;

            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 3 + Math.random() * 4;

            particle.active = true;
            particle.x = x;
            particle.y = y;
            particle.vx = Math.cos(angle) * speed;
            particle.vy = Math.sin(angle) * speed;
            particle.life = 0;
            particle.maxLife = 35 + Math.random() * 25;
            particle.size = 2 + Math.random() * 3;
            particle.color = '#ff00ff';
            particle.gravity = 0.1;
            particle.friction = 0.98;
            particle.glow = true;

            this.particles.push(particle);
        }

        // 强烈屏幕震动
        this.addScreenShake(8, 15);

        // 屏幕闪烁
        this.addScreenFlash('#ff00ff', 12);
    }

    /**
     * 创建冲刺效果
     */
    createDashEffect(x, y) {
        const particleCount = 6;

        for (let i = 0; i < particleCount; i++) {
            const particle = this.getParticleFromPool('muzzleFlash');
            if (!particle) continue;

            particle.active = true;
            particle.x = x + (Math.random() - 0.5) * 16;
            particle.y = y + (Math.random() - 0.5) * 16;
            particle.vx = (Math.random() - 0.5) * 4;
            particle.vy = (Math.random() - 0.5) * 4;
            particle.life = 0;
            particle.maxLife = 5 + Math.random() * 5;
            particle.size = 2 + Math.random() * 2;
            particle.color = '#ffffff';
            particle.gravity = 0;
            particle.friction = 0.9;
            particle.glow = true;

            this.particles.push(particle);
        }
    }

    /**
     * 获取爆炸颜色
     */
    getExplosionColor(baseColor, progress) {
        const colors = {
            '#ff6600': ['#ffff00', '#ffaa00', '#ff6600', '#cc3300'],
            '#ff0000': ['#ffffff', '#ffff00', '#ff0000', '#cc0000'],
            '#00ff00': ['#ffffff', '#88ff88', '#00ff00', '#00cc00']
        };

        const colorArray = colors[baseColor] || colors['#ff6600'];
        const index = Math.floor(progress * colorArray.length);
        return colorArray[Math.min(index, colorArray.length - 1)];
    }

    /**
     * 添加屏幕震动
     */
    addScreenShake(intensity, duration) {
        this.screenShake.intensity = Math.max(this.screenShake.intensity, intensity);
        this.screenShake.duration = Math.max(this.screenShake.duration, duration);
    }

    /**
     * 添加屏幕闪烁
     */
    addScreenFlash(color, duration) {
        this.screenFlash.intensity = Math.max(this.screenFlash.intensity, 0.8);
        this.screenFlash.duration = Math.max(this.screenFlash.duration, duration);
        this.screenFlash.color = color;
    }

    /**
     * 更新所有特效
     */
    update() {
        this.updateParticles();
        this.updateScreenEffects();
        this.updateAnimations();
    }

    /**
     * 更新粒子
     */
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            if (!particle.active) {
                this.particles.splice(i, 1);
                continue;
            }

            this.updateParticle(particle);

            if (particle.life >= particle.maxLife) {
                particle.active = false;
                this.particles.splice(i, 1);
            }
        }
    }

    /**
     * 更新单个粒子
     */
    updateParticle(particle) {
        // 记录轨迹
        if (particle.trail.length > 0) {
            const lastPos = particle.trail[particle.trail.length - 1];
            if (Math.abs(lastPos.x - particle.x) > 1 || Math.abs(lastPos.y - particle.y) > 1) {
                particle.trail.push({ x: particle.x, y: particle.y });
            }
        } else {
            particle.trail.push({ x: particle.x, y: particle.y });
        }

        // 限制轨迹长度
        if (particle.trail.length > 6) {
            particle.trail.shift();
        }

        // 更新位置
        particle.x += particle.vx;
        particle.y += particle.vy;

        // 应用物理
        particle.vy += particle.gravity;
        particle.vx *= particle.friction;
        particle.vy *= particle.friction;

        // 更新旋转
        particle.rotation += particle.rotationSpeed;

        // 更新生命周期
        particle.life++;
    }

    /**
     * 更新屏幕效果
     */
    updateScreenEffects() {
        // 更新屏幕震动
        if (this.screenShake.duration > 0) {
            this.screenShake.duration--;
            this.screenShake.intensity *= this.screenShake.decay;

            if (this.screenShake.duration <= 0) {
                this.screenShake.intensity = 0;
            }
        }

        // 更新屏幕闪烁
        if (this.screenFlash.duration > 0) {
            this.screenFlash.duration--;
            this.screenFlash.intensity *= 0.9;

            if (this.screenFlash.duration <= 0) {
                this.screenFlash.intensity = 0;
            }
        }
    }

    /**
     * 更新动画
     */
    updateAnimations() {
        for (let i = this.animations.length - 1; i >= 0; i--) {
            const animation = this.animations[i];
            animation.update();

            if (animation.finished) {
                this.animations.splice(i, 1);
            }
        }
    }

    /**
     * 渲染所有特效
     */
    render(ctx, camera) {
        this.renderParticles(ctx, camera);
        this.renderScreenEffects(ctx);
        this.renderAnimations(ctx, camera);
    }

    /**
     * 渲染粒子
     */
    renderParticles(ctx, camera) {
        for (const particle of this.particles) {
            if (!particle.active) continue;

            const screenX = particle.x - camera.x;
            const screenY = particle.y - camera.y;

            // 渲染轨迹
            this.renderParticleTrail(ctx, particle, camera);

            // 渲染粒子
            this.renderParticle(ctx, particle, screenX, screenY);
        }
    }

    /**
     * 渲染粒子轨迹
     */
    renderParticleTrail(ctx, particle, camera) {
        if (particle.trail.length < 2) return;

        ctx.save();

        for (let i = 1; i < particle.trail.length; i++) {
            const alpha = i / particle.trail.length;
            const prev = particle.trail[i - 1];
            const curr = particle.trail[i];

            ctx.globalAlpha = alpha * 0.6;
            ctx.fillStyle = particle.color;
            ctx.fillRect(
                prev.x - camera.x,
                prev.y - camera.y,
                Math.max(1, particle.size * alpha),
                Math.max(1, particle.size * alpha)
            );
        }

        ctx.restore();
    }

    /**
     * 渲染单个粒子
     */
    renderParticle(ctx, particle, x, y) {
        const lifeProgress = particle.life / particle.maxLife;
        const alpha = 1 - lifeProgress;
        const size = particle.size * (1 - lifeProgress * 0.5);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(particle.rotation);

        // 发光效果
        if (particle.glow) {
            ctx.shadowColor = particle.color;
            ctx.shadowBlur = size * 2;
        }

        // 渲染粒子
        ctx.fillStyle = particle.color;
        ctx.fillRect(-size / 2, -size / 2, size, size);

        ctx.restore();
    }

    /**
     * 渲染屏幕效果
     */
    renderScreenEffects(ctx) {
        // 屏幕震动
        if (this.screenShake.intensity > 0) {
            const offsetX = (Math.random() - 0.5) * this.screenShake.intensity;
            const offsetY = (Math.random() - 0.5) * this.screenShake.intensity;
            ctx.translate(offsetX, offsetY);
        }

        // 屏幕闪烁
        if (this.screenFlash.intensity > 0) {
            ctx.save();
            ctx.globalAlpha = this.screenFlash.intensity;
            ctx.fillStyle = this.screenFlash.color;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.restore();
        }
    }

    /**
     * 渲染动画
     */
    renderAnimations(ctx, camera) {
        for (const animation of this.animations) {
            animation.render(ctx, camera);
        }
    }

    /**
     * 清除所有特效
     */
    clear() {
        this.particles = [];
        this.animations = [];
        this.screenEffects = [];
        this.screenShake.intensity = 0;
        this.screenShake.duration = 0;
        this.screenFlash.intensity = 0;
        this.screenFlash.duration = 0;
    }

    /**
     * 获取特效统计
     */
    getStats() {
        return {
            activeParticles: this.particles.length,
            activeAnimations: this.animations.length,
            screenShake: this.screenShake.intensity > 0,
            screenFlash: this.screenFlash.intensity > 0
        };
    }
}

// 全局特效管理器
window.EffectsManager = EffectsManager;