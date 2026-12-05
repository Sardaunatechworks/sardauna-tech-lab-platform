import {
  services as fallbackServices,
  products as fallbackProducts,
  projects as fallbackProjects,
  industries as fallbackIndustries,
  articles as fallbackArticles,
  careerOpenings as fallbackCareers,
  siteSettings as fallbackSiteSettings,
  leadershipTeam as fallbackLeadershipTeam,
} from './data';
import {
  Service,
  Product,
  Project,
  Industry,
  Article,
  CareerOpening,
  ContactEnquiry,
  SiteSettings,
  TeamMember,
} from '@/types';
import { getAdminToken, loginAdmin, logoutAdmin, verifyAdminSession } from './auth';
import type { TeamMemberCMS, PartnerCMS, SectionContentCMS } from './cms-store';
import { defaultSections, defaultTeam, defaultPartners } from './cms-store';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/storage/') || url.startsWith('/api/')) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export function getAuthHeaders(includeJsonContentType = false): Record<string, string> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function fetchLive<T>(endpoint: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json && json.data !== undefined) {
      return json.data as T;
    }
    return null;
  } catch {
    return null;
  }
}

async function adminRequest<T = any>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  body?: unknown
): Promise<{ success: boolean; data?: T; message?: string }> {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    cache: 'no-store',
    headers: getAuthHeaders(body !== undefined),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const firstError = json?.errors
      ? (Object.values(json.errors)[0] as string[] | undefined)?.[0]
      : undefined;
    throw new Error(firstError || json?.message || `Request failed (${res.status})`);
  }

  return {
    success: true,
    data: json.data as T,
    message: json.message,
  };
}

// ---------------------------------------------------------------------------
// Normalizers (Backend Snake-Case <-> Frontend Types)
// ---------------------------------------------------------------------------

export function mapArticleFromApi(raw: any): Article {
  return {
    ...raw,
    featured_image: resolveMediaUrl(raw.featured_image),
    published_at: raw.published_at ? String(raw.published_at).slice(0, 10) : '',
    author: raw.author || {
      name: raw.author_name || 'Muhammad Auwal Abubakar',
      role: raw.author_role || 'Founder & CEO',
    },
  };
}

export function mapTeamMemberFromApi(raw: any): TeamMemberCMS {
  return {
    id: String(raw.id),
    name: raw.name || '',
    role: raw.role || '',
    department: raw.department || 'Engineering',
    bio: raw.short_bio || raw.full_bio || raw.bio || '',
    specialty: raw.specialty || '',
    image: resolveMediaUrl(raw.photo || raw.image),
    accentColor: raw.accent_color || raw.accentColor || '#A3E635',
    isLeader: Boolean(raw.is_leader ?? raw.isLeader),
  };
}

export function mapPartnerFromApi(raw: any): PartnerCMS {
  return {
    id: String(raw.id),
    name: raw.name || '',
    industry: raw.industry || '',
    logoText: raw.logo_text || raw.logoText || '',
    logoImage: resolveMediaUrl(raw.logo_image || raw.logoImage),
    description: raw.description || '',
    collaboration: raw.collaboration || '',
    focusArea: raw.focus_area || raw.focusArea || '',
  };
}

export function mapProductFromApi(raw: any): Product {
  return {
    ...raw,
    logo: resolveMediaUrl(raw.logo),
    featured_image: resolveMediaUrl(raw.featured_image),
    screenshots: Array.isArray(raw.screenshots)
      ? raw.screenshots.map((s: string) => resolveMediaUrl(s) || s)
      : raw.screenshots,
  };
}

export function mapProjectFromApi(raw: any): Project {
  return {
    ...raw,
    featured_image: resolveMediaUrl(raw.featured_image) || '',
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery.map((g: string) => resolveMediaUrl(g) || g)
      : raw.gallery,
  };
}

export function extractSectionsFromSettings(raw: Record<string, string> | null): SectionContentCMS {
  if (!raw) return defaultSections;
  return {
    heroTagline: raw.hero_tagline || defaultSections.heroTagline,
    heroHeadline: raw.hero_headline || defaultSections.heroHeadline,
    heroHeadlineSerif: raw.hero_headline_serif || defaultSections.heroHeadlineSerif,
    heroDescription: raw.hero_description || defaultSections.heroDescription,
    aboutStoryP1: raw.about_story_p1 || defaultSections.aboutStoryP1,
    aboutStoryP2: raw.about_story_p2 || defaultSections.aboutStoryP2,
    aboutStoryP3: raw.about_story_p3 || defaultSections.aboutStoryP3,
    missionStatement: raw.mission_statement || raw.mission || defaultSections.missionStatement,
    visionStatement: raw.vision_statement || raw.vision || defaultSections.visionStatement,
    headquarters: raw.headquarters || raw.address || defaultSections.headquarters,
    establishedYear: raw.established_year || defaultSections.establishedYear,
    brandLogo: resolveMediaUrl(raw.brand_logo) || defaultSections.brandLogo,
  };
}

export function sectionsToSettingsPayload(sections: Partial<SectionContentCMS>): Record<string, string> {
  const payload: Record<string, string> = {};
  if (sections.heroTagline !== undefined) payload.hero_tagline = sections.heroTagline;
  if (sections.heroHeadline !== undefined) payload.hero_headline = sections.heroHeadline;
  if (sections.heroHeadlineSerif !== undefined) payload.hero_headline_serif = sections.heroHeadlineSerif;
  if (sections.heroDescription !== undefined) payload.hero_description = sections.heroDescription;
  if (sections.aboutStoryP1 !== undefined) payload.about_story_p1 = sections.aboutStoryP1;
  if (sections.aboutStoryP2 !== undefined) payload.about_story_p2 = sections.aboutStoryP2;
  if (sections.aboutStoryP3 !== undefined) payload.about_story_p3 = sections.aboutStoryP3;
  if (sections.missionStatement !== undefined) payload.mission_statement = sections.missionStatement;
  if (sections.visionStatement !== undefined) payload.vision_statement = sections.visionStatement;
  if (sections.headquarters !== undefined) payload.headquarters = sections.headquarters;
  if (sections.establishedYear !== undefined) payload.established_year = sections.establishedYear;
  if (sections.brandLogo !== undefined) payload.brand_logo = sections.brandLogo || '';
  return payload;
}

// ---------------------------------------------------------------------------
// Public & Admin API Client
// ---------------------------------------------------------------------------

export const api = {
  // Public Read Endpoints (Live DB, no cache)
  getRawSettings: async (): Promise<Record<string, string>> => {
    const data = await fetchLive<Record<string, string>>('/settings');
    return data || (fallbackSiteSettings as unknown as Record<string, string>);
  },

  getSettings: async (): Promise<SiteSettings> => {
    const data = await fetchLive<Record<string, string>>('/settings');
    return {
      ...fallbackSiteSettings,
      ...(data || {}),
    } as SiteSettings;
  },

  getSections: async (): Promise<SectionContentCMS> => {
    const raw = await fetchLive<Record<string, string>>('/settings');
    return extractSectionsFromSettings(raw);
  },

  getServices: async (): Promise<Service[]> => {
    const data = await fetchLive<Service[]>('/services');
    return data ?? fallbackServices;
  },

  getServiceBySlug: async (slug: string): Promise<Service | undefined> => {
    const single = await fetchLive<Service>(`/services/${slug}`);
    if (single) return single;
    const all = await api.getServices();
    return all.find((s) => s.slug === slug);
  },

  getProducts: async (): Promise<Product[]> => {
    const data = await fetchLive<any[]>('/products');
    return data ? data.map(mapProductFromApi) : fallbackProducts;
  },

  getProductBySlug: async (slug: string): Promise<Product | undefined> => {
    const single = await fetchLive<any>(`/products/${slug}`);
    if (single) return mapProductFromApi(single);
    const all = await api.getProducts();
    return all.find((p) => p.slug === slug);
  },

  getProjects: async (): Promise<Project[]> => {
    const data = await fetchLive<any[]>('/projects');
    return data ? data.map(mapProjectFromApi) : fallbackProjects;
  },

  getProjectBySlug: async (slug: string): Promise<Project | undefined> => {
    const single = await fetchLive<any>(`/projects/${slug}`);
    if (single) return mapProjectFromApi(single);
    const all = await api.getProjects();
    return all.find((p) => p.slug === slug);
  },

  getIndustries: async (): Promise<Industry[]> => {
    const data = await fetchLive<Industry[]>('/industries');
    return data ?? fallbackIndustries;
  },

  getArticles: async (): Promise<Article[]> => {
    const data = await fetchLive<any[]>('/articles');
    return data ? data.map(mapArticleFromApi) : fallbackArticles;
  },

  getArticleBySlug: async (slug: string): Promise<Article | undefined> => {
    const single = await fetchLive<any>(`/articles/${slug}`);
    if (single) return mapArticleFromApi(single);
    const all = await api.getArticles();
    return all.find((a) => a.slug === slug);
  },

  getCareers: async (): Promise<CareerOpening[]> => {
    const data = await fetchLive<CareerOpening[]>('/careers');
    return data ?? fallbackCareers;
  },

  getCareerBySlug: async (slug: string): Promise<CareerOpening | undefined> => {
    const single = await fetchLive<CareerOpening>(`/careers/${slug}`);
    if (single) return single;
    const all = await api.getCareers();
    return all.find((c) => c.slug === slug);
  },

  getTeam: async (): Promise<TeamMember[]> => {
    const data = await fetchLive<TeamMember[]>('/team');
    return data ?? fallbackLeadershipTeam;
  },

  getTeamCMS: async (): Promise<TeamMemberCMS[]> => {
    const data = await fetchLive<any[]>('/team');
    return data ? data.map(mapTeamMemberFromApi) : defaultTeam;
  },

  getPartners: async (): Promise<PartnerCMS[]> => {
    const data = await fetchLive<any[]>('/partners');
    return data ? data.map(mapPartnerFromApi) : defaultPartners;
  },

  // Public Form Submissions
  submitEnquiry: async (
    data: ContactEnquiry
  ): Promise<{ success: boolean; message: string; errors?: Record<string, string[]> }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      return {
        success: res.ok && json.success,
        message:
          json.message ||
          (res.ok ? 'Enquiry submitted successfully.' : 'Failed to submit enquiry.'),
        errors: json.errors,
      };
    } catch {
      return {
        success: false,
        message: 'Unable to reach the server. Please check your connection and try again.',
      };
    }
  },

  submitCareerApplication: async (
    formData: FormData
  ): Promise<{ success: boolean; message: string; errors?: Record<string, string[]> }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/career-applications`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });
      const json = await res.json();
      return {
        success: res.ok && json.success,
        message:
          json.message ||
          (res.ok ? 'Application submitted successfully.' : 'Failed to submit application.'),
        errors: json.errors,
      };
    } catch {
      return {
        success: false,
        message: 'Unable to reach the server. Please check your connection and try again.',
      };
    }
  },

  // Media Upload (Admin)
  uploadMedia: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE_URL}/admin/media/upload`, {
      method: 'POST',
      headers: getAuthHeaders(false),
      body: formData,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success || !json?.data?.url) {
      throw new Error(json?.message || 'Failed to upload image to server.');
    }

    return resolveMediaUrl(json.data.url) || json.data.url;
  },

  // Admin Settings & Sections
  adminUpdateSettings: async (payload: Record<string, string>) => {
    return adminRequest<Record<string, string>>('/admin/settings', 'PUT', payload);
  },

  // Admin Services CRUD
  adminSaveService: async (service: Partial<Service>) => {
    const isExisting = Boolean(service.id && Number(service.id) > 0 && Number(service.id) < 1000000000);
    if (isExisting) {
      return adminRequest<Service>(`/admin/services/${service.id}`, 'PUT', service);
    }
    return adminRequest<Service>('/admin/services', 'POST', service);
  },
  adminDeleteService: async (id: number | string) => {
    return adminRequest(`/admin/services/${id}`, 'DELETE');
  },

  // Admin Products CRUD
  adminSaveProduct: async (product: Partial<Product>) => {
    const isExisting = Boolean(product.id && Number(product.id) > 0 && Number(product.id) < 1000000000);
    if (isExisting) {
      return adminRequest<Product>(`/admin/products/${product.id}`, 'PUT', product);
    }
    return adminRequest<Product>('/admin/products', 'POST', product);
  },
  adminDeleteProduct: async (id: number | string) => {
    return adminRequest(`/admin/products/${id}`, 'DELETE');
  },

  // Admin Projects CRUD
  adminSaveProject: async (project: Partial<Project>) => {
    const isExisting = Boolean(project.id && Number(project.id) > 0 && Number(project.id) < 1000000000);
    if (isExisting) {
      return adminRequest<Project>(`/admin/projects/${project.id}`, 'PUT', project);
    }
    return adminRequest<Project>('/admin/projects', 'POST', project);
  },
  adminDeleteProject: async (id: number | string) => {
    return adminRequest(`/admin/projects/${id}`, 'DELETE');
  },

  // Admin Team CRUD
  adminSaveTeamMember: async (member: TeamMemberCMS) => {
    const payload = {
      name: member.name,
      role: member.role,
      department: member.department,
      specialty: member.specialty || '',
      short_bio: member.bio || '',
      full_bio: member.bio || '',
      photo: member.image || null,
      accent_color: member.accentColor || '#A3E635',
      is_leader: Boolean(member.isLeader),
      visible: true,
    };
    const numericId = Number(member.id);
    const isExisting = Boolean(member.id && !member.id.startsWith('team-') && !Number.isNaN(numericId) && numericId > 0);
    if (isExisting) {
      return adminRequest(`/admin/team/${numericId}`, 'PUT', payload);
    }
    return adminRequest('/admin/team', 'POST', payload);
  },
  adminDeleteTeamMember: async (id: string | number) => {
    return adminRequest(`/admin/team/${id}`, 'DELETE');
  },

  // Admin Partners CRUD
  adminSavePartner: async (partner: PartnerCMS) => {
    const payload = {
      name: partner.name,
      industry: partner.industry,
      logo_text: partner.logoText,
      logo_image: partner.logoImage || null,
      description: partner.description,
      collaboration: partner.collaboration,
      focus_area: partner.focusArea,
      visible: true,
    };
    const numericId = Number(partner.id);
    const isExisting = Boolean(partner.id && !partner.id.startsWith('partner-') && !Number.isNaN(numericId) && numericId > 0);
    if (isExisting) {
      return adminRequest(`/admin/partners/${numericId}`, 'PUT', payload);
    }
    return adminRequest('/admin/partners', 'POST', payload);
  },
  adminDeletePartner: async (id: string | number) => {
    return adminRequest(`/admin/partners/${id}`, 'DELETE');
  },

  // Admin Articles CRUD
  adminSaveArticle: async (article: Partial<Article>) => {
    const payload = {
      ...article,
      author_name: article.author?.name || 'Muhammad Auwal Abubakar',
      author_role: article.author?.role || 'Founder & CEO',
    };
    const isExisting = Boolean(article.id && Number(article.id) > 0 && Number(article.id) < 1000000000);
    if (isExisting) {
      return adminRequest<Article>(`/admin/articles/${article.id}`, 'PUT', payload);
    }
    return adminRequest<Article>('/admin/articles', 'POST', payload);
  },
  adminDeleteArticle: async (id: number | string) => {
    return adminRequest(`/admin/articles/${id}`, 'DELETE');
  },

  // Admin Careers CRUD
  adminSaveCareer: async (career: Partial<CareerOpening>) => {
    const isExisting = Boolean(career.id && Number(career.id) > 0 && Number(career.id) < 1000000000);
    if (isExisting) {
      return adminRequest<CareerOpening>(`/admin/careers/${career.id}`, 'PUT', career);
    }
    return adminRequest<CareerOpening>('/admin/careers', 'POST', career);
  },
  adminDeleteCareer: async (id: number | string) => {
    return adminRequest(`/admin/careers/${id}`, 'DELETE');
  },

  // Admin Enquiries
  adminGetEnquiries: async (status = 'all') => {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    const res = await adminRequest<any>(`/admin/enquiries${qs}`, 'GET');
    const items = Array.isArray(res.data) ? res.data : res.data?.data || [];
    return items;
  },
  adminUpdateEnquiry: async (id: number, payload: { status?: string; admin_notes?: string }) => {
    return adminRequest(`/admin/enquiries/${id}`, 'PUT', payload);
  },
  adminDeleteEnquiry: async (id: number) => {
    return adminRequest(`/admin/enquiries/${id}`, 'DELETE');
  },

  // Admin Auth Exports
  adminLogin: loginAdmin,
  adminLogout: logoutAdmin,
  adminVerifySession: verifyAdminSession,
};

export const apiClient = api;
