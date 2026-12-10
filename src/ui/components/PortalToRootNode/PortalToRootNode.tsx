import React from 'react';
import { createPortal } from 'react-dom';
import { getRootDomNode } from 'src/ui/shared/getRootDomNode';
export function PortalToRootNode({ children }: React.PropsWithChildren) { return createPortal(children, getRootDomNode()); }
