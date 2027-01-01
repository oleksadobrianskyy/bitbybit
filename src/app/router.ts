import { useEffect, useState } from 'react';
import { clearAllPoints } from './profile';
import { takeResetParam } from './reset';

/** The page part of the hash, without ?parameters. */
function currentRoute(): string {
  return location.hash.slice(1).split('?')[0] || '/';
}

/** Hash routes work on GitHub Pages and from a local file: #/, #/grade/<id> and #/lesson/<id>. */
export function useRoute(): string {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => {
      /* ?resetData=true added to the address of an open page does not reload it */
      if (takeResetParam()) clearAllPoints();
      setRoute(currentRoute());
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return route;
}

export function gradeHref(id: string): string {
  return '#/grade/' + id;
}

export function lessonHref(id: string): string {
  return '#/lesson/' + id;
}
