import { Component } from 'react';

/**
 * Локальная граница ошибок. Нужна вокруг 3D-сцены: падение WebGL
 * не должно уносить с собой весь сайт — остальной контент читаемый и без неё.
 */
export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn('[3umph] блок не отрисован:', error);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}
