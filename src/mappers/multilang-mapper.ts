import type { multiLanguageName as MultiLanguageName, multiLanguageText as MultiLanguageText } from '@openapi/schemas/index.ts';
import type {
  MultiLanguageName as BackendMultiLanguageName,
  MultiLanguageText as BackendMultiLanguageText,
} from '@openapi-client/api.ts';

export const toMultiLanguageName = (client: BackendMultiLanguageName): MultiLanguageName => {
  return {
    en: client.langOne,
    zhHant: client.langTwo,
    zhHans: client.langThree,
  } as MultiLanguageName;
};

export const toMultiLanguageText = (client: BackendMultiLanguageText): MultiLanguageText => {
  return {
    en: client.langOne,
    zhHant: client.langTwo,
    zhHans: client.langThree,
  } as MultiLanguageText;
};
