/**
 * The Unity target: a validated ItemDocument → self-contained C# (OQS ADR-0008,
 * adopted by ADR-0001).
 *
 * Output depends on the C# base library only — not on a runtime package, and
 * not even on `UnityEngine` — so it compiles in any Unity project from 2021.2
 * (C# 9) and can be compiled and exercised outside an editor in tests.
 *
 * Files, relative to the output directory:
 *
 *   ItemData.cs      the immutable data types and EntityRef
 *   ItemRules.cs     progression, recipe matching, loot rolling — pure rules
 *   ItemCatalog.cs   document info, x- metadata, All* lists, Find* lookups
 *   Currencies.cs    CurrencyIds constants + Currencies data
 *   Items.cs         ItemIds + Items
 *   Recipes.cs       RecipeIds + Recipes
 *   LootTables.cs    LootTableIds + LootTables
 *
 * Every file is emitted even when its collection is empty, so the set of
 * files — and the types the rules reference — never depends on content.
 */

import type { ItemDocument } from '@openitem/core';
import { finalizeFiles, type EmittedFile } from '../emitted-file.js';
import { loadTemplates, type TemplateSet } from '../templates.js';
import { GENERATOR_VERSION } from '../version.js';
import { DEFAULT_UNITY_NAMESPACE, isValidNamespace } from './naming.js';
import {
  catalogView,
  CLASS,
  currencyView,
  itemView,
  lootTableView,
  recipeView,
  type CatalogFileView,
  type EntityView,
  type FileView,
} from './view-model.js';

export interface UnityOptions {
  /** C# namespace for every emitted type. Default `OpenItem.Generated`. */
  readonly namespace?: string;
}

const PARTIALS = ['header.cs'] as const;
const TEMPLATES = ['ItemData.cs', 'ItemRules.cs', 'ItemCatalog.cs', 'collection.cs'] as const;

let templates: TemplateSet | undefined;

interface CollectionSpec {
  readonly path: string;
  readonly kind: string;
  readonly kindNoun: string;
  readonly idClass: string;
  readonly dataClass: string;
  readonly dataType: string;
  readonly entities: readonly EntityView[];
}

export function generateUnity(document: ItemDocument, options: UnityOptions = {}): EmittedFile[] {
  const namespace = options.namespace ?? DEFAULT_UNITY_NAMESPACE;
  // A caller error, not a document error: the CLI checks with isValidNamespace
  // first and reports a usage error.
  if (!isValidNamespace(namespace)) throw new Error(`Not a valid C# namespace: '${namespace}'`);

  templates ??= loadTemplates('unity', TEMPLATES, PARTIALS);
  const set = templates;

  const file: FileView = {
    header: { specVersion: document.specVersion, generatorVersion: GENERATOR_VERSION },
    namespace,
  };
  const catalog: CatalogFileView = { ...file, catalog: catalogView(document, GENERATOR_VERSION) };

  const collections: CollectionSpec[] = [
    {
      path: 'Currencies.cs', kind: 'currency', kindNoun: 'currency',
      idClass: CLASS.currencyIds, dataClass: CLASS.currencies, dataType: 'CurrencyData',
      entities: document.currencies.map(currencyView),
    },
    {
      path: 'Items.cs', kind: 'item', kindNoun: 'item',
      idClass: CLASS.itemIds, dataClass: CLASS.items, dataType: 'ItemData',
      entities: document.items.map(itemView),
    },
    {
      path: 'Recipes.cs', kind: 'recipe', kindNoun: 'recipe',
      idClass: CLASS.recipeIds, dataClass: CLASS.recipes, dataType: 'RecipeData',
      entities: document.recipes.map(recipeView),
    },
    {
      path: 'LootTables.cs', kind: 'loot-table', kindNoun: 'loot table',
      idClass: CLASS.lootTableIds, dataClass: CLASS.lootTables, dataType: 'LootTableData',
      entities: document.lootTables.map(lootTableView),
    },
  ];

  const emitted: EmittedFile[] = [
    { path: 'ItemData.cs', contents: set.render('ItemData.cs', file) },
    { path: 'ItemRules.cs', contents: set.render('ItemRules.cs', file) },
    { path: 'ItemCatalog.cs', contents: set.render('ItemCatalog.cs', catalog) },
    ...collections.map(({ path, ...view }) => ({ path, contents: set.render('collection.cs', { ...file, ...view }) })),
  ];

  return finalizeFiles(emitted);
}
