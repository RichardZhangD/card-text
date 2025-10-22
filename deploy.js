// 简单的部署脚本 - 用于Vercel CLI部署
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 开始部署魂斗罗游戏到Vercel...');

try {
    // 检查是否已安装Vercel CLI
    try {
        execSync('vercel --version', { stdio: 'ignore' });
        console.log('✅ Vercel CLI 已安装');
    } catch (error) {
        console.log('📦 正在安装Vercel CLI...');
        execSync('npm install -g vercel', { stdio: 'inherit' });
    }

    // 检查项目文件
    const requiredFiles = ['index.html', 'js/engine.js', 'js/game.js', 'vercel.json'];
    for (const file of requiredFiles) {
        if (!fs.existsSync(file)) {
            throw new Error(`❌ 缺少必要文件: ${file}`);
        }
    }

    console.log('✅ 项目文件检查完成');
    console.log('📝 项目信息:');
    console.log('   - 名称: Contra Clone');
    console.log('   - 类型: 静态网站');
    console.log('   - 框架: 原生JavaScript');
    console.log('   - 分辨率: 256x224 (FC原版)');

    console.log('\n🎯 部署命令:');
    console.log('   vercel --prod');
    console.log('\n📋 手动部署步骤:');
    console.log('   1. 在项目目录中运行: vercel');
    console.log('   2. 按照提示登录Vercel账户');
    console.log('   3. 选择部署设置');
    console.log('   4. 等待部署完成');
    console.log('   5. 获取部署URL');

    console.log('\n🌐 Vercel部署指南:');
    console.log('   1. 访问 https://vercel.com');
    console.log('   2. 登录或注册账户');
    console.log('   3. 点击"New Project"');
    console.log('   4. 选择Git仓库或拖拽文件');
    console.log('   5. 配置项目设置');
    console.log('   6. 点击"Deploy"');

} catch (error) {
    console.error('❌ 部署准备失败:', error.message);
    process.exit(1);
}

console.log('\n✨ 项目已准备就绪，可以部署到Vercel！');
console.log('📁 项目路径:', __dirname);