import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function resolveFallbackCopy() {
  let lang = 'pt';
  try {
    const saved = window.localStorage.getItem('nhimy_lang');
    if (saved === 'en' || saved === 'fr' || saved === 'pt') {
      lang = saved;
    } else if (typeof navigator !== 'undefined') {
      const nav = navigator.language.toLowerCase();
      if (nav.startsWith('en')) lang = 'en';
      else if (nav.startsWith('fr')) lang = 'fr';
    }
  } catch {
    // ignore storage errors
  }

  if (lang === 'en') {
    return {
      title: 'Something went wrong',
      desc: 'An unexpected error occurred while displaying this page. Reload to continue using NHIMY TURISMO.',
      reload: 'Reload page',
    };
  }
  if (lang === 'fr') {
    return {
      title: 'Une erreur est survenue',
      desc: 'Un problème inattendu s’est produit lors de l’affichage de cette page. Rechargez pour continuer sur NHIMY TURISMO.',
      reload: 'Recharger la page',
    };
  }
  return {
    title: 'Ocorreu um erro inesperado',
    desc: 'Não foi possível apresentar esta página corretamente. Recarregue para continuar a usar o NHIMY TURISMO.',
    reload: 'Recarregar página',
  };
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled application error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const copy = resolveFallbackCopy();

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center space-y-5"
        >
          <div className="w-14 h-14 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-[#0B2545]">{copy.title}</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{copy.desc}</p>
          </div>
          <button
            type="button"
            onClick={this.handleReload}
            className="w-full py-3 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-orange-400" />
            <span>{copy.reload}</span>
          </button>
        </div>
      </div>
    );
  }
}
