import {
  back2top,
  initSpoiler,
  loadTooltip,
  modeWatcher
} from '../components';

export function basic() {
  modeWatcher();
  back2top();
  loadTooltip();
  initSpoiler();
}
