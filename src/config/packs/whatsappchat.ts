import whatsappchat from '../../locales/packs/whatsappchat.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** WhatsApp Chat to PDF (components/tools/whatsapp, logic in src/lib/whatsapp). Runs in the browser. */
export const WHATSAPPCHAT_TOOLS: PackTool[] = [
  definePackTool({
    id: 'whatsapp-chat-to-pdf', kind: 'whatsappChat', guideKey: 'whatsappChatGuide', category: 'pdf', icon: 'file-text', tier: 'popular',
    keywords: ['whatsapp chat to pdf', 'convert whatsapp chat to pdf', 'export whatsapp chat to pdf', 'whatsapp chat to pdf converter', 'whatsapp chat to pdf free online', 'whatsapp chat to pdf with photos', 'whatsapp chat to pdf with images and emoji', 'whatsapp zip to pdf', 'whatsapp txt to pdf', 'whatsapp conversation to pdf', 'save whatsapp chat as pdf', 'print whatsapp chat', 'how to print whatsapp messages', 'print whatsapp chat for court', 'whatsapp chat evidence pdf', 'whatsapp chat legal format', 'whatsapp chat pdf for lawyer', 'whatsapp chat with sha 256 hash', 'whatsapp chat with date and time', 'whatsapp chat date range pdf', 'whatsapp chat month wise pdf', 'whatsapp group chat to pdf', 'whatsapp chat to excel', 'searchable whatsapp chat pdf', 'search words in whatsapp chat', 'hide phone numbers in whatsapp chat', 'anonymise whatsapp chat', 'whatsapp chat to pdf hindi', 'whatsapp chat to pdf iphone', 'whatsapp chat to pdf android', 'whatsapp web export chat to pdf', 'whatsapp chat to pdf without upload', 'whatsapp chat to pdf any language', 'whatsapp chat to pdf offline', 'whatsapp chat to pdf no sign up', 'whatsapp chat to pdf arabic', 'whatsapp chat to pdf tamil', 'whatsapp chat to pdf urdu', 'whatsapp chat to pdf spanish', 'whatsapp chat to pdf for landlord dispute', 'whatsapp chat to pdf for complaint', 'whatsapp business chat orders to pdf', 'add cover letter to whatsapp chat pdf', 'whatsapp chat keepsake book pdf'],
  }, whatsappchat.toolCatalog),
];
