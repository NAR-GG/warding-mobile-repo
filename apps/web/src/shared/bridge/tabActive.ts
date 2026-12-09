declare global {
  interface Window {
    __wardingTabActive?: boolean;
    __wardingSetTabActive?: (active: boolean) => void;
  }
}

type TabDocument = Pick<Document, 'dispatchEvent'> & { documentElement?: Pick<Element, 'toggleAttribute'> };
type TabWindow = {
  __wardingTabActive?: boolean;
  __wardingSetTabActive?: (active: boolean) => void;
};

export function installTabActive(
  doc: TabDocument = document,
  win: TabWindow = window,
  proto: object = Document.prototype,
): () => void {
  const hiddenGet = Object.getOwnPropertyDescriptor(proto, 'hidden')?.get;
  const stateGet = Object.getOwnPropertyDescriptor(proto, 'visibilityState')?.get;
  if (hiddenGet === undefined || stateGet === undefined) return () => {};

  let active = win.__wardingTabActive !== false;
  const markHidden = () => doc.documentElement?.toggleAttribute('data-tab-hidden', !active);
  markHidden();
  Object.defineProperty(doc, 'hidden', {
    configurable: true,
    get: () => !active || (hiddenGet.call(doc) as boolean),
  });
  Object.defineProperty(doc, 'visibilityState', {
    configurable: true,
    get: () => (active ? (stateGet.call(doc) as DocumentVisibilityState) : 'hidden'),
  });
  win.__wardingSetTabActive = (next) => {
    if (next === active) return;
    active = next;
    markHidden();
    doc.dispatchEvent(new Event('visibilitychange'));
  };

  return () => {
    delete (doc as { hidden?: boolean }).hidden;
    delete (doc as { visibilityState?: string }).visibilityState;
    delete win.__wardingSetTabActive;
    doc.documentElement?.toggleAttribute('data-tab-hidden', false);
  };
}
