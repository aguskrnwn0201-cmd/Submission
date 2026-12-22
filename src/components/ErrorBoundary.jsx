import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Kesalahan render aplikasi:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="auth-page">
          <section className="auth-card" role="alert">
            <span className="eyebrow">Gangguan aplikasi</span>
            <h1>Halaman tidak dapat ditampilkan</h1>
            <p className="auth-lead">Muatan halaman mengalami gangguan. Coba muat ulang aplikasi.</p>
            <button className="button button--primary button--full" type="button" onClick={() => window.location.reload()}>
              Muat ulang
            </button>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}
