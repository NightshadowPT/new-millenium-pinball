import { GameApp } from './core/GameApp';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
if (!canvas) {
  throw new Error('Could not find #game-canvas mount element');
}

const app = new GameApp(canvas);
app.start();
