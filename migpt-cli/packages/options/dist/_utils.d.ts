/**
 * lodash 的 merge 方法在合并对象时，会跳过值为 undefined 的字段，举例：
 * ```js
 * _.merge({ a: 1 }, { a: undefined }) // { a: 1 }
 * ```
 * 但是在我们的场景下，undefined 也是一种合法的值，所以我们需要一个新的合并策略，即：
 * ```js
 * mergeWithUndefined({ a: 1 }, { a: undefined }) // { a: undefined }
 * ```
 * @param dest 目标对象
 * @param src 源对象
 */
export declare function mergeWithUndefined(dest: unknown, ...src: unknown[]): any;
