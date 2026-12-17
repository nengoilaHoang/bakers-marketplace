import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { getRecipeById } from '@/services/recipes';
import type { RecipeDetail } from '@/types/recipe';
import { ApiError, errorMessage } from '@/lib/api';

type DetailResult = {
	id: string;
	viewerId: string | undefined;
	attempt: number;
	recipe: RecipeDetail | null;
	error: string | null;
	isNotFound: boolean;
};

export function useRecipeDetail(id: string | undefined, enabled: boolean, viewerId?: string) {
	const t = useTranslations('community.errors');
	const [attempt, setAttempt] = useState(0);
	const [result, setResult] = useState<DetailResult | null>(null);

	useEffect(() => {
		if (!enabled || !id) return;

		const controller = new AbortController();

		async function loadRecipe(recipeId: string) {
			try {
				const recipe = await getRecipeById(recipeId, {
					signal: controller.signal,
				});

				if (!controller.signal.aborted) {
					setResult({
						id: recipeId,
						viewerId,
						attempt,
						recipe,
						error: null,
						isNotFound: false,
					});
				}
			} catch (error) {
				if (controller.signal.aborted) return;

				setResult({
					id: recipeId,
					viewerId,
					attempt,
					recipe: null,
					error:
						errorMessage(error, t('loadRecipes')),
					isNotFound: error instanceof ApiError && error.status === 404,
				});
			}
		}

		const requestTimer = window.setTimeout(() => void loadRecipe(id), 0);

		return () => {
			window.clearTimeout(requestTimer);
			controller.abort('cleanup');
		};
	}, [id, enabled, attempt, viewerId, t]);

	// Hide a previous recipe immediately when navigating to another ID or retrying.
	const current =
		enabled && result && result.id === id && result.viewerId === viewerId && result.attempt === attempt ? result : null;

	return {
		recipe: current?.recipe ?? null,
		error: current?.error ?? null,
		isNotFound: current?.isNotFound ?? false,
		isLoading: !current,
		retry: () => setAttempt((value) => value + 1),
	};
}
