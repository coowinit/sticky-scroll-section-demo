# Sticky 左侧菜单 + 图文滚动高亮效果

一个纯前端实现的滚动交互页面示例：左侧菜单在指定内容区域内保持粘性定位，右侧图文内容按区块滚动展示，菜单会根据当前阅读到的区块自动高亮。移动端会切换为顶部横向菜单，并让当前高亮菜单项自动平滑滚动到可视区域中间。

本示例适合用于企业官网、品牌介绍页、产品优势页、服务流程页、案例展示页、关于我们页面等长内容场景。

---

## 效果概览

页面包含以下交互效果：

1. 左侧菜单使用 `position: sticky` 实现粘性跟随。
2. 粘性菜单只在外层内容容器范围内生效，滚出容器后自动停止跟随。
3. 右侧包含 5 组图文区块。
4. 图文区块采用左图右文、右图左文交替排列。
5. 页面滚动时，根据当前右侧区块自动切换左侧菜单高亮。
6. 高亮线条为 3px，居中覆盖在 1px 灰色基准线上。
7. 移动端菜单变为顶部横向滚动导航。
8. 移动端当前高亮菜单项会自动平滑滚动到可视区域中间。
9. 右侧图片区块进入视口时有淡入上移动画。
10. 支持 `prefers-reduced-motion`，当用户系统关闭动画时自动减少动效。

---

## 文件结构

```text
sticky-scroll-demo/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── images/
│   ├── pattern-01.svg
│   ├── pattern-02.svg
│   ├── pattern-03.svg
│   ├── pattern-04.svg
│   └── pattern-05.svg
└── README.md
```

---

## 实现原理

这个效果主要由三个部分组成：

1. **CSS Sticky 定位**
2. **JS 滚动检测与菜单高亮**
3. **IntersectionObserver 触发图片入场动画**

其中，左侧菜单停止跟随的关键不在 JS，而在 HTML 结构和 CSS `position: sticky` 的配合。

---

## 一、Sticky 菜单为什么会自动停止？

核心结构如下：

```html
<section class="sticky-showcase">
  <div class="sticky-layout container">
    <aside class="sticky-menu">
      <nav class="sticky-menu__nav">
        <a href="#section-privacy">隐私优先的设计理念</a>
        <a href="#section-partner">值得长期合作的伙伴</a>
        <a href="#section-business">更高效的业务系统</a>
        <a href="#section-products">灵活组合的产品方案</a>
        <a href="#section-community">面向未来的社区承诺</a>
      </nav>
    </aside>

    <div class="content-track">
      <article class="content-panel" id="section-privacy">...</article>
      <article class="content-panel" id="section-partner">...</article>
      <article class="content-panel" id="section-business">...</article>
      <article class="content-panel" id="section-products">...</article>
      <article class="content-panel" id="section-community">...</article>
    </div>
  </div>
</section>
```

左侧菜单 `.sticky-menu` 和右侧内容 `.content-track` 必须放在同一个父级容器 `.sticky-layout` 内。

```css
.sticky-menu {
  position: sticky;
  top: 96px;
  align-self: start;
}
```

`position: sticky` 的特点是：

- 在没有滚动到指定位置前，它像普通元素一样占位。
- 滚动到 `top: 96px` 时，它会固定在视口内。
- 当父级容器滚动结束时，它不会继续跟随页面，而是停在父级容器底部。

因此，只要把左侧菜单放在图文内容的共同外层容器中，就可以自然实现“最后一组内容滚出后，菜单停止跟随”的效果，不需要额外写 JS 控制停止。

---

## 二、左侧 1px 线条与 3px 高亮线条如何重合？

左侧灰色基准线和红色高亮线条分开写会更好控制。

灰色 1px 基准线放在菜单导航容器上：

```css
.sticky-menu__nav {
  position: relative;
  display: flex;
  flex-direction: column;
}

.sticky-menu__nav::before {
  content: "";
  position: absolute;
  left: -28px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--color-line);
}
```

红色 3px 高亮线条放在当前菜单项上：

```css
.sticky-menu a::before {
  content: "";
  position: absolute;
  left: -29px;
  top: 14px;
  width: 3px;
  height: calc(100% - 28px);
  border-radius: 99px;
  background: transparent;
  transition: background 0.25s ease, height 0.25s ease;
  z-index: 1;
}

.sticky-menu a.is-active::before {
  background: var(--color-accent);
}
```

这里的关键是：

- 灰线宽度是 `1px`，位置是 `left: -28px`
- 红线宽度是 `3px`，位置是 `left: -29px`

这样红色高亮线条的中心刚好压在灰色 1px 线条中间，视觉上不会出现错位。

另外，不建议给当前菜单项添加横向位移，例如：

```css
transform: translateX(4px);
```

因为如果红色线条是菜单项的伪元素，它会跟着菜单项一起移动，导致红线和灰线分离。

---

## 三、菜单如何根据右侧区块自动高亮？

JS 会根据页面滚动位置判断当前应该激活哪个右侧区块。

关键思路是：在视口中设置一条“判断线”，例如视口高度的 35% 位置。当某个区块的顶部已经越过这条线，就把它视为当前区块。

```js
function getCurrentSection() {
  const triggerY = window.innerHeight * 0.35;
  let currentSection = sections[0];

  sections.forEach((section) => {
    const rect = section.getBoundingClientRect();

    if (rect.top <= triggerY) {
      currentSection = section;
    }
  });

  return currentSection;
}
```

然后根据当前区块的 `id` 去匹配左侧菜单的 `href`：

```js
function setActiveMenu(id) {
  if (activeMenuId === id) return;

  activeMenuId = id;
  let activeLink = null;

  menuLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${id}`;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      activeLink = link;
    }
  });

  centerActiveMenu(activeLink);
}
```

这样可以保证：

- 滚动到第 1 组内容时，第 1 个菜单高亮。
- 滚动到第 2 组内容时，第 2 个菜单高亮。
- 依次类推。
- 高亮状态不会因为区块刚进入视口一点点就过早切换。

为了减少滚动过程中的性能消耗，滚动监听使用了 `requestAnimationFrame`：

```js
let ticking = false;

function onScroll() {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      updateActiveOnScroll();
      ticking = false;
    });
    ticking = true;
  }
}

window.addEventListener("scroll", onScroll, { passive: true });
```

这样浏览器会在合适的绘制时机统一更新状态，比直接在 `scroll` 事件中频繁执行 DOM 计算更稳定。

---

## 四、移动端高亮菜单如何自动居中？

移动端左侧菜单会变成顶部横向滚动菜单：

```css
@media (max-width: 760px) {
  .sticky-menu {
    z-index: 20;
    top: 0;
    margin: 0 -16px 18px;
    padding: 0 16px;
    border-left: none;
    border-bottom: 1px solid var(--color-line);
    background: rgba(242, 244, 247, 0.92);
    backdrop-filter: blur(12px);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .sticky-menu::-webkit-scrollbar {
    display: none;
  }

  .sticky-menu__nav {
    flex-direction: row;
    gap: 24px;
    white-space: nowrap;
  }
}
```

当菜单项很多时，当前高亮项可能不在屏幕中间，所以 JS 中增加了自动居中逻辑：

```js
function centerActiveMenu(link) {
  if (!link || !mobileMenu || window.innerWidth > 760) return;

  window.requestAnimationFrame(() => {
    const menuRect = mobileMenu.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();

    const scrollOffset =
      linkRect.left -
      menuRect.left -
      menuRect.width / 2 +
      linkRect.width / 2;

    mobileMenu.scrollTo({
      left: mobileMenu.scrollLeft + scrollOffset,
      behavior: "smooth",
    });
  });
}
```

这段代码的作用是：

1. 获取菜单容器的位置和宽度。
2. 获取当前高亮菜单项的位置和宽度。
3. 计算高亮菜单项距离菜单容器中心点的偏移量。
4. 通过 `scrollTo()` 平滑滚动菜单容器，让当前项尽量居中。

---

## 五、右侧图片区块淡入上移动画如何实现？

图片动画分为两部分：

1. CSS 负责定义初始状态和显示状态。
2. JS 使用 `IntersectionObserver` 判断图片区块何时进入视口。

初始状态：

```css
.content-panel__media {
  opacity: 0;
  transform: translateY(44px);
  transition:
    opacity 0.8s ease,
    transform 0.8s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, transform;
}
```

进入视口后的状态：

```css
.content-panel.is-visible .content-panel__media {
  opacity: 1;
  transform: translateY(0);
}
```

JS 监听区块进入视口：

```js
function initRevealAnimation() {
  if (!("IntersectionObserver" in window)) {
    sections.forEach((section) => section.classList.add("is-visible"));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.22,
      rootMargin: "0px 0px -12% 0px",
    }
  );

  sections.forEach((section) => revealObserver.observe(section));
}
```

当某个 `.content-panel` 进入视口后，会添加 `.is-visible` 类名，从而触发图片淡入和上移动画。

这里使用 `observer.unobserve(entry.target)` 是为了让动画只播放一次。如果希望每次滚动进入都重新播放，可以去掉这句，并在离开视口时移除 `.is-visible`。

---

## 六、图文左右交替排列的实现方式

默认情况下，内容是左图右文：

```css
.content-panel {
  display: grid;
  grid-template-columns: minmax(280px, 420px) minmax(0, 1fr);
  gap: clamp(36px, 5vw, 72px);
  align-items: center;
}
```

偶数项改成左文右图：

```css
.content-panel:nth-child(even) {
  grid-template-columns: minmax(0, 1fr) minmax(280px, 420px);
}

.content-panel:nth-child(even) .content-panel__media {
  order: 2;
}

.content-panel:nth-child(even) .content-panel__text {
  order: 1;
}
```

这样只需要正常写 HTML，CSS 会自动让第 2、4、6 组内容变成反向布局。

移动端则统一改成上下排列，避免横向空间不足：

```css
@media (max-width: 980px) {
  .content-panel,
  .content-panel:nth-child(even) {
    grid-template-columns: 1fr;
    min-height: auto;
    padding: 64px 0;
  }

  .content-panel:nth-child(even) .content-panel__media,
  .content-panel:nth-child(even) .content-panel__text {
    order: initial;
  }
}
```

---

## 七、为什么不用复杂滚动动画库？

这个效果使用原生 CSS 和 JavaScript 就可以稳定实现，不一定需要 GSAP、ScrollMagic 或其他大型动画库。

推荐使用原生方案的原因：

1. 文件更轻，适合静态页面和 GitHub Pages。
2. 没有第三方依赖，后期维护简单。
3. `position: sticky` 对这类布局非常合适。
4. `IntersectionObserver` 性能较好，适合做进入视口检测。
5. 页面结构清晰，方便复制到企业官网或 WordPress 模板中。

如果后期需要更复杂的视差滚动、时间轴动画、元素跟随缩放等效果，再考虑引入 GSAP 会更合适。

---

## 应用场景

这个页面模块可以用于：

1. 企业官网 About Us / Why Choose Us 区域
2. 品牌理念介绍页面
3. 产品优势说明页面
4. 服务流程页面
5. 软件功能介绍页面
6. SaaS 官网解决方案页面
7. 案例展示页面
8. 招商加盟介绍页面
9. 建材、户外、家居类产品卖点展示页
10. WordPress 主题或 Elementor 自定义模块

---

## 后期优化方向

可以继续扩展以下功能：

### 1. 增加文字入场动画

目前只给图片区块增加了淡入上移动画。后期可以让标题、段落、按钮分别延迟出现，例如：

- 图片先出现
- 编号随后出现
- 标题再出现
- 段落和按钮最后出现

这样页面会更有层次感。

### 2. 增加图片轻微视差效果

滚动时可以让图片内部的 SVG 或真实图片产生轻微上下移动，形成更高级的视觉效果。

不过视差效果需要控制幅度，避免影响阅读体验。

### 3. 增加菜单进度指示

除了当前高亮项，还可以让左侧线条形成进度条效果，显示用户已经浏览到整个模块的百分之多少。

### 4. 支持动态数据渲染

如果用于真实项目，可以把 5 组内容抽成数据数组，然后通过模板循环渲染，方便后期维护。

例如：

```js
const sections = [
  {
    id: "section-privacy",
    title: "隐私优先的设计理念",
    image: "images/pattern-01.svg"
  }
];
```

### 5. 集成到 WordPress 模板

如果用于 WordPress，可以把每个区块做成自定义字段，后台填写标题、描述、按钮、图片，前台自动输出 HTML 结构。

适合配合：

- ACF
- 自定义 Post Type
- Gutenberg Block
- Elementor HTML 小工具
- 主题模板文件

### 6. 增加深色模式

可以通过 CSS 变量快速扩展深色模式：

```css
body.dark {
  --color-bg: #111827;
  --color-text: #f9fafb;
  --color-muted: #cbd5e1;
  --color-line: #374151;
}
```

### 7. 替换 SVG 为真实图片

当前示例使用花纹渐变 SVG 作为占位图。正式项目中可以替换为：

- 企业团队照片
- 产品场景图
- 软件界面截图
- 工程案例图
- 品牌宣传图

只需要保持图片路径一致，或修改 HTML 中的 `img src` 即可。

---

## 自定义修改建议

### 修改菜单数量

如果需要从 5 组改成 6 组或更多，只需要：

1. 在左侧菜单增加一个链接。
2. 在右侧增加一个对应 `id` 的 `.content-panel`。
3. 保证菜单的 `href` 和区块的 `id` 一致。

示例：

```html
<a href="#section-new">新的内容标题</a>

<article class="content-panel" id="section-new">
  ...
</article>
```

### 修改粘性菜单距离顶部的位置

```css
.sticky-menu {
  top: 96px;
}
```

如果网站有固定头部导航，可以把 `top` 改大一些，例如：

```css
.sticky-menu {
  top: 120px;
}
```

### 修改当前区块判断位置

```js
const triggerY = window.innerHeight * 0.35;
```

数值越小，菜单越早切换；数值越大，菜单越晚切换。

常用范围：

```js
0.3 ~ 0.45
```

### 修改图片动画幅度

```css
.content-panel__media {
  opacity: 0;
  transform: translateY(44px);
}
```

如果想让动画更轻微，可以改成：

```css
transform: translateY(24px);
```

如果想让动画更明显，可以改成：

```css
transform: translateY(60px);
```

---

## 兼容性说明

本示例使用的核心能力包括：

- CSS Grid
- CSS `position: sticky`
- CSS 自定义变量
- JavaScript `IntersectionObserver`
- JavaScript `requestAnimationFrame`
- JavaScript `scrollTo({ behavior: "smooth" })`

现代浏览器均支持这些能力。对于非常旧的浏览器，`IntersectionObserver` 不可用时，代码中已经提供降级逻辑：直接显示所有图片区块，不影响内容阅读。

---

## 总结

这个模块的核心不是复杂动画，而是结构设计：

```text
外层 sticky-showcase
└── sticky-layout
    ├── sticky-menu
    └── content-track
        ├── content-panel
        ├── content-panel
        ├── content-panel
        ├── content-panel
        └── content-panel
```

只要左侧菜单和右侧内容处在同一个外层布局容器中，`position: sticky` 就可以自然实现“区域内粘性跟随，区域结束后停止”。

再配合少量 JavaScript，就可以实现菜单高亮、移动端菜单自动居中和图片入场动画。
