'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CMSData,
  defaultCMSData,
  TeamMemberCMS,
  PartnerCMS,
  SectionContentCMS,
} from './cms-store';
import {
  api,
  extractSectionsFromSettings,
  sectionsToSettingsPayload,
} from './api';
import {
  Service,
  Product,
  Project,
  Article,
  CareerOpening,
  SiteSettings,
} from '@/types';

const EVENT_KEY = 'stl_cms_update';

async function fetchLiveCMSData(): Promise<CMSData> {
  const [
    rawSettings,
    services,
    products,
    projects,
    team,
    partners,
    articles,
    careers,
  ] = await Promise.all([
    api.getRawSettings(),
    api.getServices(),
    api.getProducts(),
    api.getProjects(),
    api.getTeamCMS(),
    api.getPartners(),
    api.getArticles(),
    api.getCareers(),
  ]);

  return {
    sections: extractSectionsFromSettings(rawSettings),
    services,
    products,
    projects,
    team,
    partners,
    articles,
    careers,
    settings: {
      ...defaultCMSData.settings,
      ...rawSettings,
    } as SiteSettings,
    lastUpdated: Date.now(),
  };
}

export function useCMS() {
  const [data, setData] = useState<CMSData>(defaultCMSData);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const refresh = useCallback(async () => {
    const live = await fetchLiveCMSData();
    setData(live);
    setIsLoaded(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: live }));
    }
    return live;
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchLiveCMSData().then((live) => {
      if (mounted) {
        setData(live);
        setIsLoaded(true);
      }
    });

    const handleCustomUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<CMSData>;
      if (customEvent.detail) {
        setData(customEvent.detail);
      }
    };

    window.addEventListener(EVENT_KEY, handleCustomUpdate);
    return () => {
      mounted = false;
      window.removeEventListener(EVENT_KEY, handleCustomUpdate);
    };
  }, []);

  const withMutation = useCallback(
    async (fn: () => Promise<unknown>) => {
      setIsSaving(true);
      try {
        await fn();
        return await refresh();
      } finally {
        setIsSaving(false);
      }
    },
    [refresh]
  );

  const updateSections = useCallback(
    (sections: Partial<SectionContentCMS>) =>
      withMutation(() => api.adminUpdateSettings(sectionsToSettingsPayload(sections))),
    [withMutation]
  );

  const saveService = useCallback(
    (service: Service) => withMutation(() => api.adminSaveService(service)),
    [withMutation]
  );

  const deleteService = useCallback(
    (id: string | number) => withMutation(() => api.adminDeleteService(id)),
    [withMutation]
  );

  const saveProduct = useCallback(
    (product: Product) => withMutation(() => api.adminSaveProduct(product)),
    [withMutation]
  );

  const deleteProduct = useCallback(
    (id: string | number) => withMutation(() => api.adminDeleteProduct(id)),
    [withMutation]
  );

  const saveProject = useCallback(
    (project: Project) => withMutation(() => api.adminSaveProject(project)),
    [withMutation]
  );

  const deleteProject = useCallback(
    (id: string | number) => withMutation(() => api.adminDeleteProject(id)),
    [withMutation]
  );

  const saveTeamMember = useCallback(
    (member: TeamMemberCMS) => withMutation(() => api.adminSaveTeamMember(member)),
    [withMutation]
  );

  const deleteTeamMember = useCallback(
    (id: string) => withMutation(() => api.adminDeleteTeamMember(id)),
    [withMutation]
  );

  const savePartner = useCallback(
    (partner: PartnerCMS) => withMutation(() => api.adminSavePartner(partner)),
    [withMutation]
  );

  const deletePartner = useCallback(
    (id: string) => withMutation(() => api.adminDeletePartner(id)),
    [withMutation]
  );

  const saveArticle = useCallback(
    (article: Article) => withMutation(() => api.adminSaveArticle(article)),
    [withMutation]
  );

  const deleteArticle = useCallback(
    (id: string | number) => withMutation(() => api.adminDeleteArticle(id)),
    [withMutation]
  );

  const saveCareer = useCallback(
    (career: CareerOpening) => withMutation(() => api.adminSaveCareer(career)),
    [withMutation]
  );

  const deleteCareer = useCallback(
    (id: string | number) => withMutation(() => api.adminDeleteCareer(id)),
    [withMutation]
  );

  const updateSettings = useCallback(
    (settings: Partial<SiteSettings>) => {
      const payload: Record<string, string> = {};
      Object.entries(settings).forEach(([key, val]) => {
        if (val !== undefined) payload[key] = String(val ?? '');
      });
      return withMutation(() => api.adminUpdateSettings(payload));
    },
    [withMutation]
  );

  return {
    data,
    isLoaded,
    isSaving,
    refresh,
    updateSections,
    saveService,
    deleteService,
    saveProduct,
    deleteProduct,
    saveProject,
    deleteProject,
    saveTeamMember,
    deleteTeamMember,
    savePartner,
    deletePartner,
    saveArticle,
    deleteArticle,
    saveCareer,
    deleteCareer,
    updateSettings,
    resetToDefault: refresh,
  };
}
