/** Snapshot leve para que cada distrito tenha um dispose() previsível. */
export function beginDistrictScope(context, name, { globalKeys = [] } = {}) {
  if (!context?.scene || !Array.isArray(context.scene.children)) {
    throw new TypeError(`O distrito ${name} precisa de context.scene.`);
  }
  const scene = context.scene;
  const originalSceneObjects = new Set(scene.children);
  const originalColliders = new Set(context.colliders || []);
  const originalOccluders = new Set(context.occ || []);
  const originalInteractions = new Set(context.interactions || []);
  const hookKeys = ['liveTick', 'npcTick', 'npcInit'];
  const originalHooks = new Map(hookKeys.map(key => [key, context[key]]));
  let ownedHooks = null;
  const target = context.window || globalThis.window;
  const originalWindowDescriptors = new Map();
  for (const key of globalKeys) {
    originalWindowDescriptors.set(key, Object.getOwnPropertyDescriptor(target, key) || null);
  }
  let ownedWindowDescriptors = null;

  const sameDescriptor = (left, right) => {
    if (!left || !right) return left === right;
    return left.value === right.value && left.get === right.get && left.set === right.set
      && left.configurable === right.configurable && left.enumerable === right.enumerable
      && left.writable === right.writable;
  };
  const originalBodyNodes = new Set(target.document?.body?.children || []);
  let disposed = false;

  return {
    captureGlobals() {
      ownedWindowDescriptors = new Map(globalKeys.map(key => [key, Object.getOwnPropertyDescriptor(target, key) || null]));
      ownedHooks = new Map(hookKeys.map(key => [key, context[key]]));
      return this;
    },
    dispose() {
      if (disposed) return false;
      disposed = true;

      // Restaura callbacks apenas se outro sistema ainda não os substituiu.
      const expectedHooks = ownedHooks || new Map(hookKeys.map(key => [key, context[key]]));
      for (const [key, expected] of expectedHooks) {
        if (context[key] !== expected) continue;
        try { context[key] = originalHooks.get(key); } catch { /* getter somente leitura */ }
      }

      // Remove objetos adicionados diretamente à cena por este distrito.
      const addedRoots = scene.children.filter(object => !originalSceneObjects.has(object));
      for (const object of addedRoots.reverse()) {
        scene.remove(object);
        object.traverse?.(child => child.geometry?.dispose?.());
      }

      // Remove somente as referências adicionadas após o início do build.
      for (const [collection, baseline] of [
        [context.colliders, originalColliders],
        [context.occ, originalOccluders],
        [context.interactions, originalInteractions],
      ]) {
        if (Array.isArray(collection)) {
          for (let index = collection.length - 1; index >= 0; index -= 1) {
            if (!baseline.has(collection[index])) collection.splice(index, 1);
          }
        }
      }

      // Restaura globals de integração criadas/substituídas por esta região.
      const expectedGlobals = ownedWindowDescriptors || new Map(globalKeys.map(key => [key, Object.getOwnPropertyDescriptor(target, key) || null]));
      for (const [key, expected] of expectedGlobals) {
        const current = Object.getOwnPropertyDescriptor(target, key) || null;
        // Não sobrescreve um callback/global que outro sistema instalou depois deste distrito.
        if (!sameDescriptor(current, expected)) continue;
        const previous = originalWindowDescriptors.get(key);
        if (previous) Object.defineProperty(target, key, previous);
        else if (Object.prototype.hasOwnProperty.call(target, key)) delete target[key];
      }

      // Interfaces criadas durante o build (ex.: painel de loja) também pertencem ao distrito.
      const body = target.document?.body;
      if (body) {
        [...body.children].forEach(node => {
          if (!originalBodyNodes.has(node)) node.remove();
        });
      }

      context.events?.emit('district:disposed', { name });
      return true;
    },
  };
}
