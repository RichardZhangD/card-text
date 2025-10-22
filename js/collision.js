/**
 * 魂斗罗碰撞检测系统
 * 精确的AABB碰撞检测和物理交互
 */

class CollisionSystem {
    constructor() {
        // 空间分割 - 提高碰撞检测性能
        this.gridSize = 32;
        this.spatialGrid = new Map();

        // 碰撞层定义
        this.collisionLayers = {
            player: 0x0001,
            enemy: 0x0002,
            bullet: 0x0004,
            terrain: 0x0008,
            powerup: 0x0010,
            boss: 0x0020
        };

        // 碰撞矩阵 - 定义哪些层可以相互碰撞
        this.collisionMatrix = {
            player: ['enemy', 'bullet', 'terrain', 'powerup'],
            enemy: ['player', 'bullet', 'terrain'],
            bullet: ['player', 'enemy', 'terrain', 'boss'],
            terrain: ['player', 'enemy', 'bullet'],
            powerup: ['player'],
            boss: ['bullet']
        };

        // 碰撞缓存 - 避免重复计算
        this.collisionCache = new Map();
        this.cacheTimeout = 5; // 缓存有效期（帧）

        // 物理参数
        this.physics = {
            gravity: 0.5,
            friction: 0.8,
            airResistance: 0.95,
            bounceThreshold: 2.0
        };
    }

    /**
     * 更新空间分割网格
     */
    updateSpatialGrid(entities) {
        this.spatialGrid.clear();

        for (const entity of entities) {
            if (!entity.active) continue;

            const gridCells = this.getGridCells(entity);
            for (const cell of gridCells) {
                const key = `${cell.x},${cell.y}`;
                if (!this.spatialGrid.has(key)) {
                    this.spatialGrid.set(key, []);
                }
                this.spatialGrid.get(key).push(entity);
            }
        }
    }

    /**
     * 获取实体占据的网格单元
     */
    getGridCells(entity) {
        const cells = [];
        const startX = Math.floor(entity.x / this.gridSize);
        const startY = Math.floor(entity.y / this.gridSize);
        const endX = Math.floor((entity.x + entity.width) / this.gridSize);
        const endY = Math.floor((entity.y + entity.height) / this.gridSize);

        for (let x = startX; x <= endX; x++) {
            for (let y = startY; y <= endY; y++) {
                cells.push({ x, y });
            }
        }

        return cells;
    }

    /**
     * 获取可能碰撞的实体列表
     */
    getPotentialCollisions(entity) {
        const candidates = new Set();
        const gridCells = this.getGridCells(entity);

        for (const cell of gridCells) {
            const key = `${cell.x},${cell.y}`;
            const cellEntities = this.spatialGrid.get(key);
            if (cellEntities) {
                for (const other of cellEntities) {
                    if (other !== entity && this.canCollide(entity, other)) {
                        candidates.add(other);
                    }
                }
            }
        }

        return Array.from(candidates);
    }

    /**
     * 检查两个实体是否可以碰撞
     */
    canCollide(entityA, entityB) {
        if (!entityA.collisionLayer || !entityB.collisionLayer) return true;

        const entityALayers = Array.isArray(entityA.collisionLayer) ? entityA.collisionLayer : [entityA.collisionLayer];
        const entityBLayers = Array.isArray(entityB.collisionLayer) ? entityB.collisionLayer : [entityB.collisionLayer];

        for (const layerA of entityALayers) {
            for (const layerB of entityBLayers) {
                const canCollide = this.collisionMatrix[layerA]?.includes(layerB) ||
                                 this.collisionMatrix[layerB]?.includes(layerA);
                if (canCollide) return true;
            }
        }

        return false;
    }

    /**
     * AABB碰撞检测
     */
    checkAABBCollision(rectA, rectB) {
        const cacheKey = `${rectA.id || rectA.x}-${rectA.y}-${rectB.id || rectB.x}-${rectB.y}`;

        // 检查缓存
        if (this.collisionCache.has(cacheKey)) {
            const cached = this.collisionCache.get(cacheKey);
            if (window.game.frameCount - cached.frame < this.cacheTimeout) {
                return cached.result;
            }
        }

        const result = rectA.x < rectB.x + rectB.width &&
                      rectA.x + rectA.width > rectB.x &&
                      rectA.y < rectB.y + rectB.height &&
                      rectA.y + rectA.height > rectB.y;

        // 缓存结果
        this.collisionCache.set(cacheKey, {
            result: result,
            frame: window.game.frameCount
        });

        return result;
    }

    /**
     * 获取碰撞信息
     */
    getCollisionInfo(rectA, rectB) {
        if (!this.checkAABBCollision(rectA, rectB)) {
            return null;
        }

        const overlapLeft = (rectA.x + rectA.width) - rectB.x;
        const overlapRight = (rectB.x + rectB.width) - rectA.x;
        const overlapTop = (rectA.y + rectA.height) - rectB.y;
        const overlapBottom = (rectB.y + rectB.height) - rectA.y;

        const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

        let collisionSide = 'left';
        let overlapX = overlapLeft;
        let overlapY = overlapTop;

        if (minOverlap === overlapRight) {
            collisionSide = 'right';
            overlapX = -overlapRight;
        } else if (minOverlap === overlapLeft) {
            collisionSide = 'left';
            overlapX = overlapLeft;
        } else if (minOverlap === overlapBottom) {
            collisionSide = 'bottom';
            overlapY = -overlapBottom;
        } else {
            collisionSide = 'top';
            overlapY = overlapTop;
        }

        return {
            side: collisionSide,
            overlapX: overlapX,
            overlapY: overlapY,
            overlap: minOverlap
        };
    }

    /**
     * 玩家地面碰撞检测
     */
    checkGroundCollision(player) {
        const playerBottom = player.y + player.height;
        const groundY = 200; // 地面高度
        const tolerance = 4; // 容差值

        if (playerBottom >= groundY - tolerance && playerBottom <= groundY + tolerance && player.vy >= 0) {
            return {
                hit: true,
                y: groundY - player.height,
                surface: 'ground'
            };
        }

        // 检查平台碰撞
        if (window.game.levelManager) {
            const terrain = window.game.levelManager.terrain;
            for (const block of terrain) {
                if (block.type === 'platform' || block.type === 'ground') {
                    const collision = this.checkPlatformCollision(player, block);
                    if (collision.hit) {
                        return collision;
                    }
                }
            }
        }

        return { hit: false };
    }

    /**
     * 平台碰撞检测
     */
    checkPlatformCollision(player, platform) {
        const playerBottom = player.y + player.height;
        const playerNextBottom = player.y + player.height + player.vy;
        const platformTop = platform.y;

        // 玩家正在下落且将要落在平台上
        if (player.vy > 0 &&
            playerBottom <= platformTop &&
            playerNextBottom >= platformTop &&
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width) {

            return {
                hit: true,
                y: platform.y - player.height,
                surface: 'platform'
            };
        }

        return { hit: false };
    }

    /**
     * 天花板碰撞检测
     */
    checkCeilingCollision(player) {
        const playerTop = player.y;
        const playerNextTop = player.y + player.vy;

        if (window.game.levelManager) {
            const terrain = window.game.levelManager.terrain;
            for (const block of terrain) {
                if (this.checkAABBCollision(player, block)) {
                    const collisionInfo = this.getCollisionInfo(player, block);
                    if (collisionInfo && collisionInfo.side === 'bottom') {
                        return {
                            hit: true,
                            y: block.y + block.height,
                            block: block
                        };
                    }
                }
            }
        }

        return { hit: false };
    }

    /**
     * 墙壁碰撞检测
     */
    checkWallCollision(player) {
        if (window.game.levelManager) {
            const terrain = window.game.levelManager.terrain;
            for (const block of terrain) {
                if (this.checkAABBCollision(player, block)) {
                    const collisionInfo = this.getCollisionInfo(player, block);
                    if (collisionInfo && (collisionInfo.side === 'left' || collisionInfo.side === 'right')) {
                        return {
                            hit: true,
                            x: collisionInfo.side === 'left' ?
                                block.x + block.width : block.x - player.width,
                            side: collisionInfo.side,
                            block: block
                        };
                    }
                }
            }
        }

        return { hit: false };
    }

    /**
     * 子弹与地形碰撞
     */
    checkBulletTerrainCollision(bullet) {
        if (window.game.levelManager) {
            const terrain = window.game.levelManager.terrain;
            for (const block of terrain) {
                if (this.checkAABBCollision(bullet, block)) {
                    // 可破坏方块
                    if (block.destructible) {
                        this.destroyBlock(block);
                    }
                    return { hit: true, block: block };
                }
            }
        }
        return { hit: false };
    }

    /**
     * 破坏方块
     */
    destroyBlock(block) {
        block.health = (block.health || 1) - 1;

        if (block.health <= 0) {
            // 创建破坏特效
            if (window.game.effects) {
                window.game.effects.createBlockDestroyEffect(block.x + block.width/2, block.y + block.height/2);
            }

            // 从地形中移除
            if (window.game.levelManager) {
                const index = window.game.levelManager.terrain.indexOf(block);
                if (index > -1) {
                    window.game.levelManager.terrain.splice(index, 1);
                }
            }

            // 音效
            if (window.game.audio) {
                window.game.audio.playSound('blockDestroy');
            }
        }
    }

    /**
     * 玩家与敌人碰撞
     */
    checkPlayerEnemyCollision(player) {
        if (window.game.enemyManager) {
            for (const enemy of window.game.enemyManager.enemies) {
                if (this.checkAABBCollision(player, enemy)) {
                    return { hit: true, enemy: enemy };
                }
            }
        }
        return { hit: false };
    }

    /**
     * 玩家与道具碰撞
     */
    checkPlayerPowerUpCollision(player) {
        if (window.game.levelManager) {
            for (const powerup of window.game.levelManager.powerups) {
                if (this.checkAABBCollision(player, powerup)) {
                    return { hit: true, powerup: powerup };
                }
            }
        }
        return { hit: false };
    }

    /**
     * 物理响应处理
     */
    resolveCollision(entityA, entityB, collisionInfo) {
        if (!collisionInfo) return;

        // 根据碰撞类型处理
        if (entityA.type === 'player' && entityB.type === 'terrain') {
            this.resolvePlayerTerrainCollision(entityA, entityB, collisionInfo);
        } else if (entityA.type === 'bullet' && entityB.type === 'terrain') {
            this.resolveBulletTerrainCollision(entityA, entityB, collisionInfo);
        } else if (entityA.type === 'player' && entityB.type === 'enemy') {
            this.resolvePlayerEnemyCollision(entityA, entityB, collisionInfo);
        } else if (entityA.type === 'bullet' && entityB.type === 'enemy') {
            this.resolveBulletEnemyCollision(entityA, entityB, collisionInfo);
        }
    }

    /**
     * 玩家与地形碰撞响应
     */
    resolvePlayerTerrainCollision(player, terrain, collisionInfo) {
        switch (collisionInfo.side) {
            case 'top':
                player.y = collisionInfo.y - player.height;
                player.vy = 0;
                player.onGround = true;
                break;
            case 'bottom':
                player.y = collisionInfo.y;
                player.vy = 0;
                break;
            case 'left':
            case 'right':
                player.x = collisionInfo.x;
                player.vx = 0;
                break;
        }
    }

    /**
     * 子弹与地形碰撞响应
     */
    resolveBulletTerrainCollision(bullet, terrain, collisionInfo) {
        // 子弹被销毁或反弹
        if (bullet.pierce) {
            // 穿透子弹继续飞行
            return;
        } else {
            // 普通子弹被销毁
            if (window.game.weapons) {
                window.game.weapons.deactivateBullet(bullet);
            }
        }
    }

    /**
     * 玩家与敌人碰撞响应
     */
    resolvePlayerEnemyCollision(player, enemy, collisionInfo) {
        // 玩家受伤
        if (!player.invulnerable && player.state !== 'dying') {
            player.die();
        }
    }

    /**
     * 子弹与敌人碰撞响应
     */
    resolveBulletEnemyCollision(bullet, enemy, collisionInfo) {
        // 敌人受伤
        if (enemy.takeDamage) {
            enemy.takeDamage(bullet.damage, bullet.owner);
        }

        // 子弹处理
        if (!bullet.pierce) {
            if (window.game.weapons) {
                window.game.weapons.deactivateBullet(bullet);
            }
        }
    }

    /**
     * 应用物理力
     */
    applyForce(entity, fx, fy) {
        entity.vx += fx;
        entity.vy += fy;
    }

    /**
     * 应用重力
     */
    applyGravity(entity) {
        if (!entity.onGround) {
            entity.vy += this.physics.gravity;
            if (entity.maxFallSpeed && entity.vy > entity.maxFallSpeed) {
                entity.vy = entity.maxFallSpeed;
            }
        }
    }

    /**
     * 应用摩擦力
     */
    applyFriction(entity) {
        if (entity.onGround) {
            entity.vx *= this.physics.friction;
        } else {
            entity.vx *= this.physics.airResistance;
        }

        // 防止微小的漂移
        if (Math.abs(entity.vx) < 0.1) {
            entity.vx = 0;
        }
    }

    /**
     * 射线检测
     */
    raycast(startX, startY, endX, endY, layers = ['terrain']) {
        const dx = endX - startX;
        const dy = endY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const steps = Math.ceil(distance);

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = startX + dx * t;
            const y = startY + dy * t;

            // 检查该点是否有碰撞
            const rayPoint = { x: x, y: y, width: 1, height: 1 };
            const collisions = this.getPotentialCollisions(rayPoint);

            for (const hit of collisions) {
                if (layers.includes(hit.collisionLayer || hit.type)) {
                    return {
                        hit: true,
                        point: { x: x, y: y },
                        distance: i,
                        target: hit
                    };
                }
            }
        }

        return { hit: false };
    }

    /**
     * 圆形区域检测
     */
    circleCast(centerX, centerY, radius, layers = []) {
        const hits = [];
        const entities = window.game ? [
            ...window.game.enemyManager.enemies,
            ...window.game.players,
            ...window.game.levelManager.terrain
        ] : [];

        for (const entity of entities) {
            if (!entity.active) continue;

            const distance = this.getDistance(centerX, centerY, entity.x + entity.width/2, entity.y + entity.height/2);

            if (distance <= radius) {
                if (layers.length === 0 || layers.includes(entity.collisionLayer || entity.type)) {
                    hits.push({
                        entity: entity,
                        distance: distance,
                        direction: this.getDirection(centerX, centerY, entity.x + entity.width/2, entity.y + entity.height/2)
                    });
                }
            }
        }

        return hits;
    }

    /**
     * 计算距离
     */
    getDistance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 计算方向
     */
    getDirection(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.sqrt(dx * dx + dy * dy);

        return {
            x: dx / distance,
            y: dy / distance
        };
    }

    /**
     * 清除缓存
     */
    clearCache() {
        this.collisionCache.clear();
    }

    /**
     * 调试渲染
     */
    renderDebug(ctx, camera) {
        // 渲染空间分割网格
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.3)';
        ctx.lineWidth = 1;

        for (let x = 0; x < ctx.canvas.width; x += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(x - camera.x % this.gridSize, 0);
            ctx.lineTo(x - camera.x % this.gridSize, ctx.canvas.height);
            ctx.stroke();
        }

        for (let y = 0; y < ctx.canvas.height; y += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y - camera.y % this.gridSize);
            ctx.lineTo(ctx.canvas.width, y - camera.y % this.gridSize);
            ctx.stroke();
        }

        // 渲染碰撞检测信息
        ctx.fillStyle = '#00ff00';
        ctx.font = '10px monospace';
        ctx.fillText(`Collision Cache: ${this.collisionCache.size}`, 10, 100);
        ctx.fillText(`Spatial Grid Cells: ${this.spatialGrid.size}`, 10, 115);
    }

    /**
     * 获取碰撞统计
     */
    getStats() {
        return {
            cacheSize: this.collisionCache.size,
            gridCells: this.spatialGrid.size,
            physicsChecks: this.physicsChecks || 0
        };
    }
}

// 全局碰撞系统
window.CollisionSystem = CollisionSystem;