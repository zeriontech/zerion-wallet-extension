import * as styles from './styles.module.css';

export function removeNotification(el: HTMLElement) {
  el.classList.add(styles.fadeOut);
  setTimeout(() => {
    el.remove();
  }, 300);
}
