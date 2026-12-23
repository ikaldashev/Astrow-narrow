import type { Locale } from './i18n';

export const siteConfig = {
  name: 'Ivan Kaldashev',
  shortName: 'Notebook',
  description: 'A content-focused Astro theme inspired by Hugo Narrow.',
  author: {
    name: 'Securing Devops Notebook',
    title: {
      en: '',
      'zh-cn': ''
    },
    description: {
      en: 'A digital notebook documenting my journey through cybersecurity, infrastructure, networking, and open-source software.',
      'zh-cn': '写作、项目与笔记 —— 一个保持克制、注重结构感的内容空间。'
    },
    avatar: '/hacker.gif', 
    social: [
      { name: 'GitHub', url: 'https://github.com/ikaldashev', icon: 'simple-icons:github' },
      { name: 'Email', url: 'mailto:kaldshev@gmail.com', icon: 'lucide:mail' }
    ]
  },
  contentWidth: '56rem',
  ui: {
    navbar: {
      sticky: true
    },
    dock: {
      enabled: true
    }
  },
  nav: ['posts', { label: { en: 'Defense', 'zh-cn': '纵深防御' }, href: '/defense/', icon: 'lucide:shield' }, 'projects', 'archives', 'tags'],
  footerNav: ['archives', 'tags'],
  comments: {
    enabled: false,
    provider: 'giscus',
    giscus: {
      repo: '',
      repoId: '',
      category: '',
      categoryId: '',
      mapping: 'pathname',
      strict: '0',
      reactionsEnabled: '1',
      emitMetadata: '0',
      inputPosition: 'bottom',
      theme: 'abyss'
    }
  },
  analytics: {
    enabled: false,
    provider: 'umami',
    umami: {
      src: '',
      websiteId: '',
      domains: ''
    }
  },
  gallery: {
    enabled: true,
    defaultLayout: 'justified',
    gap: 10,
    targetRowHeight: 220,
    lastRowBehavior: 'center',
    columnWidth: 220,
    columns: 'auto'
  },
  lightbox: {
    enabled: true
  },
  post: {
    recentCount: 5,
    relatedCount: 3,
    license: {
      enabled: true,
      name: 'CC BY-NC-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      description: 'This work is licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License.'
    }
  }
} satisfies {
  name: string;
  shortName: string;
  description: string;
  author: {
    name: string;
    title: Record<Locale, string>;
    description: Record<Locale, string>;
    avatar: string;
    social: Array<{ name: string; url: string; icon: string }>;
  };
  contentWidth: string;
  ui: {
    navbar: {
      sticky: boolean;
    };
    dock: {
      enabled: boolean;
    };
  };
  nav: Array<string | { label: Record<Locale, string>; href: string; icon: string }>;
  footerNav: Array<string | { label: Record<Locale, string>; href: string; icon: string }>;
  comments: Record<string, any>;
  analytics: Record<string, any>;
  gallery: Record<string, any>;
  lightbox: Record<string, any>;
  post: {
    recentCount?: number;
    relatedCount: number;
    license: {
      enabled: boolean;
      name: string;
      url: string;
      description: string;
    };
  };
};