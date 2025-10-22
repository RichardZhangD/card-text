# 🚀 魂斗罗游戏部署指南

## 快速部署到Vercel

### 方法1: 使用Vercel CLI (推荐)

1. **安装Vercel CLI** (如果尚未安装):
```bash
npm install -g vercel
```

2. **部署项目**:
```bash
# 在项目目录中运行
vercel

# 或者一键部署到生产环境
vercel --prod
```

3. **按照提示完成部署**:
   - 登录Vercel账户
   - 选择项目设置 (使用默认配置即可)
   - 等待部署完成
   - 获取部署URL

### 方法2: 通过Vercel网站部署

1. **访问Vercel**:
   - 打开 https://vercel.com
   - 登录或注册账户

2. **创建新项目**:
   - 点击 "New Project"
   - 选择 "Import Git Repository" 或 "Upload"

3. **上传文件**:
   - 将整个项目文件夹拖拽到上传区域
   - 或者先上传到GitHub再连接

4. **配置项目**:
   - Framework Preset: 选择 "Other"
   - Build Command: 留空 (静态站点)
   - Output Directory: 留空 (根目录)

5. **部署**:
   - 点击 "Deploy" 按钮
   - 等待部署完成

### 方法3: 使用GitHub集成

1. **推送到GitHub**:
```bash
# 创建新的GitHub仓库 (在GitHub网站上)
# 然后将本地项目推送到GitHub

git remote add origin https://github.com/你的用户名/contra-clone.git
git branch -M main
git push -u origin main
```

2. **连接GitHub到Vercel**:
   - 在Vercel控制台点击 "New Project"
   - 选择 "Import Git Repository"
   - 选择你的GitHub仓库
   - 点击 "Import"

3. **配置和部署**:
   - 保持默认设置
   - 点击 "Deploy"

## 📋 项目配置

项目已经包含了必要的配置文件:

### `vercel.json` - Vercel配置
```json
{
  "version": 2,
  "builds": [
    {
      "src": "index.html",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/$1"
    }
  ]
}
```

### `package.json` - 项目信息
包含项目名称、描述和基本配置。

## 🌐 部署后的URL

部署成功后，你将获得一个类似这样的URL:
```
https://contra-clone-xxx.vercel.app
```

## ✅ 验证部署

部署完成后，访问提供的URL，你应该能看到:
1. 魂斗罗游戏标题页面
2. 游戏菜单 (1人游戏、2人游戏等)
3. 能够正常开始游戏

## 🔧 问题解决

### 常见问题

1. **部署失败**:
   - 确保所有文件都已添加到Git
   - 检查网络连接
   - 验证Vercel账户状态

2. **游戏无法加载**:
   - 检查浏览器控制台错误
   - 确认Web Audio API被支持
   - 验证文件路径正确

3. **性能问题**:
   - 使用现代浏览器
   - 关闭其他占用资源的标签页
   - 确保稳定的网络连接

### 浏览器要求
- Chrome 70+ (推荐)
- Firefox 65+
- Safari 12+
- Edge 79+

需要支持:
- Web Audio API
- Canvas 2D
- ES6+ JavaScript

## 📊 项目统计

- **总代码行数**: ~8000行
- **JavaScript文件**: 10个
- **游戏分辨率**: 256x224 (FC原版)
- **目标帧率**: 60 FPS
- **文件大小**: ~500KB (压缩后)

## 🎮 游戏特色

- ✅ 精确还原FC原版操作手感
- ✅ 支持双人合作模式
- ✅ 5种武器类型
- ✅ 6种敌人类型 + Boss战
- ✅ 完整关卡系统
- ✅ 8位风格音效
- ✅ 丰富的视觉特效
- ✅ 输入录制回放功能

---

**祝你玩得愉快！** 🎮✨

如果部署过程中遇到问题，请查看Vercel官方文档或联系支持团队。"}

## 🎯 一键部署

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/contra-clone)

**点击上方按钮直接部署到Vercel！**