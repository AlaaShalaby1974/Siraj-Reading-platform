/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as books from "../books.js";
import type * as challenges from "../challenges.js";
import type * as competitions from "../competitions.js";
import type * as dailyChallenges from "../dailyChallenges.js";
import type * as favorites from "../favorites.js";
import type * as http from "../http.js";
import type * as readingProgress from "../readingProgress.js";
import type * as readingRooms from "../readingRooms.js";
import type * as recommendations from "../recommendations.js";
import type * as reviews from "../reviews.js";
import type * as router from "../router.js";
import type * as search from "../search.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  books: typeof books;
  challenges: typeof challenges;
  competitions: typeof competitions;
  dailyChallenges: typeof dailyChallenges;
  favorites: typeof favorites;
  http: typeof http;
  readingProgress: typeof readingProgress;
  readingRooms: typeof readingRooms;
  recommendations: typeof recommendations;
  reviews: typeof reviews;
  router: typeof router;
  search: typeof search;
}>;
declare const fullApiWithMounts: typeof fullApi;

export declare const api: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "internal">
>;

export declare const components: {};
