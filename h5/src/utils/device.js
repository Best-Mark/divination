// 设备判断：PC 用桌面壳（左侧导航+顶栏+多栏内容），移动端用移动壳（顶栏+底部 tabbar）
// 同一套路由与页面组件，只换壳与样式；按视口与指针类型实时响应
import { ref, onMounted, onUnmounted } from 'vue';

const PC_QUERY = '(min-width: 1024px) and (pointer: fine)';

export function useDevice() {
  const isPC = ref(typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia(PC_QUERY).matches
    : false);

  let mql = null;
  function update(e) { isPC.value = e.matches; }

  onMounted(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    mql = window.matchMedia(PC_QUERY);
    isPC.value = mql.matches;
    if (mql.addEventListener) mql.addEventListener('change', update);
    else if (mql.addListener) mql.addListener(update);
  });

  onUnmounted(() => {
    if (!mql) return;
    if (mql.removeEventListener) mql.removeEventListener('change', update);
    else if (mql.removeListener) mql.removeListener(update);
  });

  return { isPC };
}
