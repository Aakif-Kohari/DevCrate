// Central tool registry.
//
// This is the ONLY shared file a new-tool PR is allowed to touch —
// everything else about a tool lives inside its own folder.
// Add exactly ONE line per new tool. Do not remove or reorder existing lines
// unless you are the one who added them.

import type { ComponentType } from 'react'
import type { CategorySlug } from './categories'
import jsonFormatterMeta from './json-formatter/meta'
import JsonFormatter from './json-formatter'
import httpStatusCodesMeta from './http-status-codes/meta'
import HttpStatusCodes from './http-status-codes'
import uuidGeneratorMeta from './uuid-generator/meta'
import UuidGenerator from './uuid-generator'
import durationConverterMeta from './duration-converter/meta'
import DurationConverter from './duration-converter'
import textBinaryHexMeta from './text-binary-hex/meta'
import TextBinaryHex from './text-binary-hex'
import ageCalculatorMeta from './age-calculator/meta'
import AgeCalculator from './age-calculator'
import aspectRatioMeta from './aspect-ratio-calculator/meta'
import AspectRatioCalculator from './aspect-ratio-calculator'
import csvMarkdownMeta from './csv-markdown-table/meta'
import CsvMarkdownTable from './csv-markdown-table'
import pxRemMeta from './px-rem-converter/meta'
import PxRemConverter from './px-rem-converter'
import colorShadesGeneratorMeta from './color-shades-generator/meta'
import ColorShadesGenerator from './color-shades-generator'
import jsonStringEscapeMeta from './json-string-escape/meta'
import JsonStringEscape from './json-string-escape'
import numberBaseConverterMeta from './number-base-converter/meta'
import NumberBaseConverter from './number-base-converter'
import dateDifferenceMeta from './date-difference-calculator/meta'
import DateDifferenceCalculator from './date-difference-calculator'
import wordCounterMeta from './word-counter/meta'
import WordCounter from './word-counter'
import caseConverterMeta from './case-converter/meta'
import CaseConverter from './case-converter'
import csvJsonConverterMeta from './csv-json-converter/meta'
import CsvJsonConverter from './csv-json-converter'
import slugifyMeta from './slugify/meta'
import SlugGenerator from './slugify'
import urlEncoderDecoderMeta from './url-encoder-decoder/meta'
import UrlEncoderDecoder from './url-encoder-decoder'
import imageToBase64Meta from './image-to-base64/meta'
import ImageToBase64 from './image-to-base64'
import unixTimestampConverterMeta from './unix-timestamp-converter/meta'
import UnixTimestampConverter from './unix-timestamp-converter'
import htmlEntityEncoderMeta from './html-entity-encoder/meta'
import HtmlEntityEncoder from './html-entity-encoder'
import queryStringParserMeta from './query-string-parser/meta'
import QueryStringParser from './query-string-parser'
import colorConverterMeta from './color-converter/meta'
import ColorConverter from './color-converter'
import passwordGeneratorMeta from './password-generator/meta'
import PasswordGenerator from './password-generator'
import chmodCalculatorMeta from './chmod-calculator/meta'
import ChmodCalculator from './chmod-calculator'
import jwtDecoderMeta from './jwt-decoder/meta'
import JwtDecoder from './jwt-decoder'
import base64ToolMeta from './base64-tool/meta'
import Base64Tool from './base64-tool'
import morseCodeMeta from './morse-code/meta'
import MorseCodeTranslator from './morse-code'
import urlParserMeta from './url-parser/meta'
import UrlParser from './url-parser'

export interface ToolMeta {
  slug: string
  name: string
  description: string
  tags: string[]
  /** Which category page this tool is grouped under — see tools/categories.ts. */
  category: CategorySlug
}

export interface ToolEntry {
  meta: ToolMeta
  Component: ComponentType
}

export const toolRegistry: ToolEntry[] = [
  // <-- new tools are registered below this line, one per PR -->
  { meta: ageCalculatorMeta, Component: AgeCalculator },
  { meta: aspectRatioMeta, Component: AspectRatioCalculator },
  { meta: csvMarkdownMeta, Component: CsvMarkdownTable },
  { meta: pxRemMeta, Component: PxRemConverter },
  { meta: colorShadesGeneratorMeta, Component: ColorShadesGenerator },
  { meta: textBinaryHexMeta, Component: TextBinaryHex },
  { meta: jsonStringEscapeMeta, Component: JsonStringEscape },
  { meta: numberBaseConverterMeta, Component: NumberBaseConverter },
  { meta: durationConverterMeta, Component: DurationConverter },
  { meta: dateDifferenceMeta, Component: DateDifferenceCalculator },
  { meta: wordCounterMeta, Component: WordCounter },
  { meta: caseConverterMeta, Component: CaseConverter },
  { meta: jsonFormatterMeta, Component: JsonFormatter },
  { meta: httpStatusCodesMeta, Component: HttpStatusCodes },
  { meta: uuidGeneratorMeta, Component: UuidGenerator },
  { meta: csvJsonConverterMeta, Component: CsvJsonConverter },
  { meta: slugifyMeta, Component: SlugGenerator },
  { meta: urlEncoderDecoderMeta, Component: UrlEncoderDecoder },
  { meta: imageToBase64Meta, Component: ImageToBase64 },
  { meta: unixTimestampConverterMeta, Component: UnixTimestampConverter },
  { meta: htmlEntityEncoderMeta, Component: HtmlEntityEncoder },
  { meta: queryStringParserMeta, Component: QueryStringParser },
  { meta: colorConverterMeta, Component: ColorConverter },
  { meta: passwordGeneratorMeta, Component: PasswordGenerator },
  { meta: chmodCalculatorMeta, Component: ChmodCalculator },
  { meta: jwtDecoderMeta, Component: JwtDecoder },
  { meta: base64ToolMeta, Component: Base64Tool },
  { meta: morseCodeMeta, Component: MorseCodeTranslator },
  { meta: urlParserMeta, Component: UrlParser },
]

/** Looks up a registered tool by its URL slug. */
export function getToolBySlug(slug: string): ToolEntry | undefined {
  return toolRegistry.find((t) => t.meta.slug === slug)
}

/** Returns all registered tools assigned to a category. */
export function getToolsByCategory(categorySlug: CategorySlug): ToolEntry[] {
  return toolRegistry.filter((t) => t.meta.category === categorySlug)
}
