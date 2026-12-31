<template>
  <header class="topbar">
    <div class="topbar-inner">
      <span class="brand">Oakwood Chronicles</span>
      <nav aria-label="Main navigation">
        <router-link to="/">Adventure</router-link>
        <router-link to="/about">About</router-link>
      </nav>
    </div>
  </header>
  <main class="shell">
    <router-view/>
  </main>
</template>

<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  background: #101a17;
  color: #f2f4e9;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  line-height: 1.5;
}
.topbar {
  border-bottom: 1px solid #34483e;
  background: #17251f;
}
.topbar-inner {
  max-width: 1160px;
  margin: auto;
  padding: 8px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.brand {
  font-family: Georgia, serif;
  font-size: clamp(1.25rem, 3.5vw, 1.6rem);
  font-weight: bold;
  color: #e9d39d;
}
nav { display: flex; flex-wrap: wrap; gap: 6px; }
nav a {
  min-height: 44px;
  display: flex;
  align-items: center;
  padding: 10px 16px;
  color: #c9d7cd;
  font-weight: 600;
  text-decoration: none;
  border-radius: 8px;
}
nav a:hover { background: #263a30; }
nav a.router-link-exact-active {
  background: #344b38;
  color: #f1f3d2;
  text-decoration: underline;
  text-underline-offset: 4px;
}
:focus-visible { outline: 3px solid #f1d48b; outline-offset: 3px; }
.shell { max-width: 1160px; margin: auto; padding: 12px 24px 32px; }
@media (max-width: 480px) {
  .topbar-inner { padding: 12px 16px; gap: 8px; }
  .topbar-inner nav { width: auto; }
  nav a { text-align: center; padding: 8px; font-size: .85rem; }
  .shell { padding: 10px 12px 24px; }
}
</style>
