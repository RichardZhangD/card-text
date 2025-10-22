/**
 * 魂斗罗音频系统
 * Web Audio API 实现的8位风格音效和背景音乐
 */

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.musicGain = null;

        // 音频状态
        this.enabled = true;
        this.musicEnabled = true;
        this.sfxEnabled = true;
        this.masterVolume = 0.7;
        this.musicVolume = 0.5;
        this.sfxVolume = 0.8;

        // 音效缓存
        this.sounds = new Map();
        this.music = new Map();

        // 当前播放的音乐
        this.currentMusic = null;
        this.musicSource = null;
        this.musicStartTime = 0;
        this.musicPausedTime = 0;

        // 8位音效生成器
        this.soundGenerators = {
            shoot: this.generateShootSound.bind(this),
            jump: this.generateJumpSound.bind(this),
            enemyDeath: this.generateEnemyDeathSound.bind(this),
            playerDeath: this.generatePlayerDeathSound.bind(this),
            explosion: this.generateExplosionSound.bind(this),
            powerup: this.generatePowerUpSound.bind(this),
            bossPhase: this.generateBossPhaseSound.bind(this),
            blockDestroy: this.generateBlockDestroySound.bind(this),
            '1up': this.generate1UpSound.bind(this)
        };

        // 音乐生成器
        this.musicGenerators = {
            jungleTheme: this.generateJungleTheme.bind(this),
            baseTheme: this.generateBaseTheme.bind(this),
            bossTheme: this.generateBossTheme.bind(this)
        };

        this.initializeAudio();
    }

    async initializeAudio() {
        try {
            // 创建音频上下文
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // 创建主增益节点
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = this.masterVolume;
            this.masterGain.connect(this.audioContext.destination);

            // 创建音效和音乐增益节点
            this.sfxGain = this.audioContext.createGain();
            this.sfxGain.gain.value = this.sfxVolume;
            this.sfxGain.connect(this.masterGain);

            this.musicGain = this.audioContext.createGain();
            this.musicGain.gain.value = this.musicVolume;
            this.musicGain.connect(this.masterGain);

            console.log('音频系统初始化成功');
        } catch (error) {
            console.error('音频系统初始化失败:', error);
            this.enabled = false;
        }
    }

    /**
     * 恢复音频上下文（需要用户交互）
     */
    async resumeAudio() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            try {
                await this.audioContext.resume();
                console.log('音频上下文已恢复');
            } catch (error) {
                console.error('音频上下文恢复失败:', error);
            }
        }
    }

    /**
     * 播放音效
     */
    playSound(soundName, volume = 1.0, pitch = 1.0) {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;

        // 恢复音频上下文
        this.resumeAudio();

        const generator = this.soundGenerators[soundName];
        if (generator) {
            try {
                generator(volume, pitch);
            } catch (error) {
                console.error(`播放音效 ${soundName} 失败:`, error);
            }
        } else {
            console.warn(`未知音效: ${soundName}`);
        }
    }

    /**
     * 播放音乐
     */
    playMusic(musicName, loop = true) {
        if (!this.enabled || !this.musicEnabled || !this.audioContext) return;

        // 停止当前音乐
        this.stopMusic();

        const generator = this.musicGenerators[musicName];
        if (generator) {
            try {
                this.currentMusic = musicName;
                this.musicStartTime = this.audioContext.currentTime;
                generator(loop);
            } catch (error) {
                console.error(`播放音乐 ${musicName} 失败:`, error);
            }
        } else {
            console.warn(`未知音乐: ${musicName}`);
        }
    }

    /**
     * 停止音乐
     */
    stopMusic() {
        if (this.musicSource) {
            this.musicSource.stop();
            this.musicSource = null;
        }
        this.currentMusic = null;
    }

    /**
     * 暂停音乐
     */
    pauseMusic() {
        if (this.musicSource && this.audioContext) {
            this.musicPausedTime = this.audioContext.currentTime - this.musicStartTime;
            this.stopMusic();
        }
    }

    /**
     * 恢复音乐
     */
    resumeMusic() {
        if (this.currentMusic && this.musicPausedTime > 0) {
            this.playMusic(this.currentMusic);
        }
    }

    /**
     * 设置音量
     */
    setVolume(type, volume) {
        switch (type) {
            case 'master':
                this.masterVolume = Math.max(0, Math.min(1, volume));
                if (this.masterGain) {
                    this.masterGain.gain.value = this.masterVolume;
                }
                break;
            case 'sfx':
                this.sfxVolume = Math.max(0, Math.min(1, volume));
                if (this.sfxGain) {
                    this.sfxGain.gain.value = this.sfxVolume;
                }
                break;
            case 'music':
                this.musicVolume = Math.max(0, Math.min(1, volume));
                if (this.musicGain) {
                    this.musicGain.gain.value = this.musicVolume;
                }
                break;
        }
    }

    /**
     * 切换音效开关
     */
    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        return this.sfxEnabled;
    }

    /**
     * 切换音乐开关
     */
    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;

        if (this.musicEnabled) {
            this.resumeMusic();
        } else {
            this.pauseMusic();
        }

        return this.musicEnabled;
    }

    /**
     * 生成射击音效
     */
    generateShootSound(volume = 1.0, pitch = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        // 设置滤波器
        filter.type = 'highpass';
        filter.frequency.value = 1000;

        // 设置振荡器
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(800 * pitch, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400 * pitch, this.audioContext.currentTime + 0.1);

        // 设置增益
        gainNode.gain.setValueAtTime(0.3 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

        // 连接节点
        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        // 播放
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    /**
     * 生成跳跃音效
     */
    generateJumpSound(volume = 1.0, pitch = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(200 * pitch, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400 * pitch, this.audioContext.currentTime + 0.15);

        gainNode.gain.setValueAtTime(0.2 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

        oscillator.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.15);
    }

    /**
     * 生成敌人死亡音效
     */
    generateEnemyDeathSound(volume = 1.0, pitch = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.value = 500;

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(300 * pitch, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50 * pitch, this.audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.3 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }

    /**
     * 生成玩家死亡音效
     */
    generatePlayerDeathSound(volume = 1.0, pitch = 1.0) {
        const oscillator1 = this.audioContext.createOscillator();
        const oscillator2 = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator1.type = 'sawtooth';
        oscillator1.frequency.setValueAtTime(400 * pitch, this.audioContext.currentTime);
        oscillator1.frequency.exponentialRampToValueAtTime(100 * pitch, this.audioContext.currentTime + 0.5);

        oscillator2.type = 'square';
        oscillator2.frequency.setValueAtTime(200 * pitch, this.audioContext.currentTime);
        oscillator2.frequency.exponentialRampToValueAtTime(50 * pitch, this.audioContext.currentTime + 0.5);

        gainNode.gain.setValueAtTime(0.4 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

        oscillator1.connect(gainNode);
        oscillator2.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator1.start();
        oscillator2.start();
        oscillator1.stop(this.audioContext.currentTime + 0.5);
        oscillator2.stop(this.audioContext.currentTime + 0.5);
    }

    /**
     * 生成爆炸音效
     */
    generateExplosionSound(volume = 1.0, pitch = 1.0) {
        const noiseBuffer = this.createNoiseBuffer();
        const noiseSource = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        noiseSource.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, this.audioContext.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.5 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        noiseSource.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        noiseSource.start();
        noiseSource.stop(this.audioContext.currentTime + 0.3);
    }

    /**
     * 生成道具音效
     */
    generatePowerUpSound(volume = 1.0, pitch = 1.0) {
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        const oscillators = [];
        const gainNode = this.audioContext.createGain();

        notes.forEach((freq, index) => {
            const oscillator = this.audioContext.createOscillator();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(freq * pitch, this.audioContext.currentTime + index * 0.1);
            oscillator.connect(gainNode);
            oscillators.push(oscillator);
        });

        gainNode.gain.setValueAtTime(0.3 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
        gainNode.connect(this.sfxGain);

        oscillators.forEach((osc, index) => {
            osc.start(this.audioContext.currentTime + index * 0.1);
            osc.stop(this.audioContext.currentTime + index * 0.1 + 0.4);
        });
    }

    /**
     * 生成Boss阶段音效
     */
    generateBossPhaseSound(volume = 1.0, pitch = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        filter.type = 'bandpass';
        filter.frequency.value = 500;
        filter.Q.value = 10;

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(200 * pitch, this.audioContext.currentTime);
        oscillator.frequency.linearRampToValueAtTime(400 * pitch, this.audioContext.currentTime + 0.2);
        oscillator.frequency.linearRampToValueAtTime(100 * pitch, this.audioContext.currentTime + 0.4);

        gainNode.gain.setValueAtTime(0.4 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.5);
    }

    /**
     * 生成方块破坏音效
     */
    generateBlockDestroySound(volume = 1.0, pitch = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        filter.type = 'highpass';
        filter.frequency.value = 800;

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(150 * pitch, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50 * pitch, this.audioContext.currentTime + 0.15);

        gainNode.gain.setValueAtTime(0.3 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 0.15);
    }

    /**
     * 生成1UP音效
     */
    generate1UpSound(volume = 1.0, pitch = 1.0) {
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // 上升音阶
        const oscillators = [];
        const gainNode = this.audioContext.createGain();

        notes.forEach((freq, index) => {
            const oscillator = this.audioContext.createOscillator();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(freq * pitch, this.audioContext.currentTime + index * 0.08);
            oscillator.connect(gainNode);
            oscillators.push(oscillator);
        });

        gainNode.gain.setValueAtTime(0.4 * volume * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.6);
        gainNode.connect(this.sfxGain);

        oscillators.forEach((osc, index) => {
            osc.start(this.audioContext.currentTime + index * 0.08);
            osc.stop(this.audioContext.currentTime + index * 0.08 + 0.4);
        });
    }

    /**
     * 生成丛林主题音乐
     */
    generateJungleTheme(loop = true) {
        const tempo = 120;
        const beatDuration = 60 / tempo;

        // 简化的8位风格音乐生成
        const melody = [
            { freq: 523.25, duration: beatDuration },     // C5
            { freq: 587.33, duration: beatDuration },     // D5
            { freq: 659.25, duration: beatDuration },     // E5
            { freq: 698.46, duration: beatDuration },     // F5
            { freq: 783.99, duration: beatDuration * 2 }, // G5
            { freq: 698.46, duration: beatDuration },     // F5
            { freq: 659.25, duration: beatDuration },     // E5
            { freq: 587.33, duration: beatDuration * 2 }  // D5
        ];

        this.playSequence(melody, loop, 'jungle');
    }

    /**
     * 生成基地主题音乐
     */
    generateBaseTheme(loop = true) {
        const tempo = 140;
        const beatDuration = 60 / tempo;

        const melody = [
            { freq: 440.00, duration: beatDuration },     // A4
            { freq: 493.88, duration: beatDuration },     // B4
            { freq: 523.25, duration: beatDuration },     // C5
            { freq: 587.33, duration: beatDuration },     // D5
            { freq: 659.25, duration: beatDuration * 2 }, // E5
            { freq: 587.33, duration: beatDuration },     // D5
            { freq: 523.25, duration: beatDuration },     // C5
            { freq: 493.88, duration: beatDuration * 2 }  // B4
        ];

        this.playSequence(melody, loop, 'base');
    }

    /**
     * 生成Boss主题音乐
     */
    generateBossTheme(loop = true) {
        const tempo = 160;
        const beatDuration = 60 / tempo;

        const melody = [
            { freq: 261.63, duration: beatDuration },     // C4
            { freq: 311.13, duration: beatDuration },     // Eb4
            { freq: 349.23, duration: beatDuration },     // F4
            { freq: 415.30, duration: beatDuration },     // Ab4
            { freq: 466.16, duration: beatDuration * 2 }, // Bb4
            { freq: 415.30, duration: beatDuration },     // Ab4
            { freq: 349.23, duration: beatDuration },     // F4
            { freq: 311.13, duration: beatDuration * 2 }  // Eb4
        ];

        this.playSequence(melody, loop, 'boss');
    }

    /**
     * 播放音符序列
     */
    playSequence(notes, loop = true, theme = 'default') {
        if (!this.audioContext) return;

        let currentTime = this.audioContext.currentTime;
        const noteSpacing = 0.05; // 音符间隔

        const playNote = (freq, duration) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            // 根据主题设置音色
            switch (theme) {
                case 'jungle':
                    oscillator.type = 'square';
                    filter.type = 'lowpass';
                    filter.frequency.value = 2000;
                    break;
                case 'base':
                    oscillator.type = 'sawtooth';
                    filter.type = 'bandpass';
                    filter.frequency.value = 1000;
                    break;
                case 'boss':
                    oscillator.type = 'pulse';
                    filter.type = 'lowpass';
                    filter.frequency.value = 800;
                    break;
                default:
                    oscillator.type = 'square';
            }

            oscillator.frequency.setValueAtTime(freq, currentTime);
            gainNode.gain.setValueAtTime(0.2 * this.musicVolume, currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + duration);

            oscillator.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.musicGain);

            oscillator.start(currentTime);
            oscillator.stop(currentTime + duration);

            currentTime += duration + noteSpacing;
        };

        // 播放序列
        notes.forEach(note => {
            playNote(note.freq, note.duration);
        });

        // 循环播放
        if (loop) {
            const totalDuration = notes.reduce((sum, note) => sum + note.duration + noteSpacing, 0);

            setTimeout(() => {
                if (this.currentMusic === theme + 'Theme') {
                    this.playSequence(notes, loop, theme);
                }
            }, totalDuration * 1000);
        }
    }

    /**
     * 创建噪音缓冲
     */
    createNoiseBuffer() {
        const bufferSize = this.audioContext.sampleRate * 0.1; // 0.1秒噪音
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        return buffer;
    }

    /**
     * 获取音频状态
     */
    getAudioState() {
        return {
            enabled: this.enabled,
            sfxEnabled: this.sfxEnabled,
            musicEnabled: this.musicEnabled,
            masterVolume: this.masterVolume,
            sfxVolume: this.sfxVolume,
            musicVolume: this.musicVolume,
            currentMusic: this.currentMusic,
            audioContextState: this.audioContext ? this.audioContext.state : 'unsupported'
        };
    }
}

// 全局音频管理器
window.AudioManager = AudioManager;