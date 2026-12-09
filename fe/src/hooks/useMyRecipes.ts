import { useCallback, useEffect, useState } from 'react';

import { getMyRecipes, getUserPublicRecipes } from '@/services/recipes';
import type { Recipe } from '@/types/recipe';
import { errorMessage } from '@/lib/api';

function getErrorMessage(error: unknown): string {
  return errorMessage(error, 'Không thể tải công thức. Vui lòng thử lại.');
}

export function useUserPublicRecipes(userId?: string) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecipes() {
      try {
        const data = userId
          ? await getUserPublicRecipes(userId, controller.signal)
          : await getMyRecipes(controller.signal);

        if (!controller.signal.aborted) {
          setRecipes(data);
          setError(null);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    const requestTimer = window.setTimeout(() => void loadRecipes(), 0);

    return () => {
      window.clearTimeout(requestTimer);
      controller.abort('cleanup');
    };
  }, [attempt, userId]);

  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    setAttempt((currentAttempt) => currentAttempt + 1);
  }, []);

  return { recipes, isLoading, error, retry };
}
