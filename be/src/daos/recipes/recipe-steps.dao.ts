import db from '#/db/index.js';
import {
	Step,
	type StepCreate,
	type StepUpdate,
} from '#/models/recipes/recipe-steps.model.js';
import type { Knex } from 'knex';

type StepUpdateItem = StepUpdate & { id: string };

class StepDAO {
  private readonly tableName = 'recipe_steps';
  private readonly db = db;

  public async create(
    data: StepCreate[],
    trx?: Knex.Transaction,
  ): Promise<Step[]> {
    if (trx) {
      const created = await trx<Step>(this.tableName)
        .insert(data)
        .returning('*');
      return created.map((step) => new Step(step));
    }

    return this.db.instance.transaction((transaction) =>
      this.create(data, transaction),
    );
  }

  public async getStepImageIds(
    ids: string[],
    trx?: Knex.Transaction,
  ): Promise<string[]> {
    if (ids.length === 0) return [];
    const knex = trx ?? this.db.instance;
    const steps = await knex(this.tableName)
      .select('coverImgId')
      .whereIn('id', ids)
      .whereNotNull('coverImgId');
    return steps.map((step) => step.coverImgId as string);
  }

  public async update(
    data: StepUpdateItem[],
    trx?: Knex.Transaction,
  ): Promise<Step[]> {
    if (trx) {
      const updated = await Promise.all(
        data.map(async ({ id, ...changes }) => {
          const [step] = await trx<Step>(this.tableName)
            .where('id', id)
            .update(changes)
            .returning('*');

          return step ? new Step(step) : undefined;
        }),
      );

      return updated.filter((step): step is Step => step !== undefined);
    }

    return this.db.instance.transaction((transaction) =>
      this.update(data, transaction),
    );
  }

  public async delete(ids: string[], trx?: Knex.Transaction): Promise<Step[]> {
    if (trx) {
      const deleted = await trx<Step>(this.tableName)
        .whereIn('id', ids)
        .del()
        .returning('*');
      return deleted.map((step) => new Step(step));
    }

    return this.db.instance.transaction((transaction) =>
      this.delete(ids, transaction),
    );
  }

  public async getAllByRecipeId(recipeId: string): Promise<Step[]> {
    const data = await this.db
      .instance<Step>(this.tableName)
      .leftJoin(
        'files as cover_file',
        'cover_file.id',
        `${this.tableName}.coverImgId`,
      )
      .select(`${this.tableName}.*`, 'cover_file.url as coverImgUrl')
      .where(`${this.tableName}.recipeId`, recipeId)
      .orderBy(`${this.tableName}.stepOrder`, 'asc');
    return data.map((step) => new Step(step));
  }

  public async deleteByRecipeId(recipeId: string): Promise<Step[]> {
    return this.db.instance.transaction(async (trx) => {
      const deleted = await trx<Step>(this.tableName)
        .where('recipeId', recipeId)
        .del()
        .returning('*');
      return deleted.map((step) => new Step(step));
    });
  }
}

export default new StepDAO();
