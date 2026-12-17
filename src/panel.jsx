import React, { useSyncExternalStore } from 'react';
import { TAB_ID, TAB_KIND, parseSideAddress } from './controller.js';

function ChatGlyph({ status }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.1 17.3a8.9 8.9 0 1 1 3.6 2.6L4 21l1.1-3.7Z" />
    {status === 'running' && <path d="M8.5 11.5h.1m3.4 0h.1m3.4 0h.1" strokeWidth="2.5" />}
    {(status === 'attention' || status === 'failed') && <path d="M12 7.5v5m0 3v.1" />}
  </svg>;
}

function NewSide({ sessionId, chats }) {
  return <button type="button" className="dsh-side-chat-open" title="新建侧聊" aria-label="新建侧聊"
    onClick={() => { void chats.open(sessionId, { fresh: true }).catch(error => chats.notify(sessionId, error)); }}>
    <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M8 2.5v11M2.5 8h11" /></svg>
  </button>;
}

function SideTitle({ chats, useTabInfo }) {
  const { tab } = useTabInfo();
  const id = parseSideAddress(tab.contentId)?.childId;
  const title = useSyncExternalStore(chats.subscribe, () => chats.byChild.get(id)?.title);
  return <span className="dsh-side-chat-label" title={title}>{title ?? '侧聊'}</span>;
}

function panelItems(chats, parentId, statuses) {
  let previous, previousStatus, rows;
  return {
    subscribe(listener) {
      const off = chats.subscribe(listener);
      const offStatus = statuses.subscribe(listener);
      return () => { off(); offStatus(); };
    },
    getSnapshot() {
      const current = chats.getSnapshot();
      const status = statuses.getSnapshot();
      if (current === previous && status === previousStatus) return rows;
      previous = current;
      previousStatus = status;
      rows = [];
      for (const entry of chats.byChild.values()) {
        if (entry.parentId !== parentId || entry.phase !== 'ready') continue;
        const state = status.get(entry.childId);
        rows.push({
          id: entry.childId, text: entry.title ?? '新侧聊', time: null,
          status: state?.pendingInteraction ? 'attention' : state?.running ? 'running'
            : state?.completionFailed ? 'failed' : entry.title ? 'done' : 'inactive',
          action: { kind: 'goto', onClick: entry.show },
        });
      }
      return rows;
    },
  };
}

export function mountSidePanel(ctx, chats) {
  // Older clients without the panel can still use the command and the tab.
  ctx.inject(['uiSession', 'uiSession.sessionStatus', 'sessionPanelActivities'], scope => {
    scope.effect(() => scope.sessionPanelActivities.register({
      id: TAB_ID, order: 180, title: () => '侧边聊天',
      observe: sessionId => panelItems(chats, sessionId, scope.uiSession.sessionStatus),
    }), 'side-chat: session panel');
    // Without a panel, leave the selection intact so /side can restore it.
    scope.effect(() => ctx.sidebarRight.registerCloseHandler(TAB_KIND, (parentId, tab) => {
      const target = parseSideAddress(tab.contentId);
      if (target?.parentId === parentId && chats.owns(parentId, target.childId)) chats.tabClosed(parentId, target.childId);
    }), 'side-chat: detach tab');
  });
  for (const name of ['conversation.session.panel.activity.icon', 'conversation.session.panel.activity.item.status']) {
    ctx.slots.inject(name, () => ctx.slots.register({ name, key: TAB_ID }, ChatGlyph));
  }
  ctx.slots.inject('conversation.session.panel.section.actions', () => ctx.slots.register({
    name: 'conversation.session.panel.section.actions', key: TAB_ID, inject: () => ({ chats }),
  }, NewSide));
  ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title', key: TAB_ID, inject: () => ({ chats }),
  }, SideTitle));
}
