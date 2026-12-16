'use client';

import React, { useRef, useState } from 'react';
import { useFinance } from '@/lib/finance-context';
import { parseNaturalText, ParsedItem } from '@/lib/mock-parser';
import { compressImageToBase64 } from '@/lib/image-utils';
import { getTodayYMD } from '@/lib/format';
import { PreviewCards } from './preview-cards';
import { Camera, Mic, Send, Sparkles } from 'lucide-react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike extends Event {
  results: {
    0: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function QuickInput() {
  const { addTransactions, showToast, todayYMD } = useFinance();
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewItems, setPreviewItems] = useState<ParsedItem[] | null>(null);
  const [previewWarnings, setPreviewWarnings] = useState<string[]>([]);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const handleSubmit = async (textToParse?: string) => {
    const text = (textToParse ?? inputText).trim();
    if (!text) return;

    setIsProcessing(true);
    try {
      const res = await fetch('/api/ai/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          todayYMD: todayYMD || getTodayYMD(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal memproses teks');

      const items: ParsedItem[] = Array.isArray(data.items) ? data.items : [];
      const warnings: string[] = Array.isArray(data.warnings) ? data.warnings : [];

      if (items.length === 0) {
        showToast('Tidak ada transaksi terdeteksi. Coba: "makan 25rb"');
      } else {
        setPreviewItems(items);
        setPreviewWarnings(warnings);
      }
    } catch (_) {
      const fallback = parseNaturalText(text);
      if (fallback.items.length === 0) {
        showToast('Tidak ada transaksi terdeteksi. Coba: "makan 25rb"');
      } else {
        setPreviewItems(fallback.items);
        setPreviewWarnings(fallback.warnings);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVoiceInput = () => {
    if (isListeningVoice && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListeningVoice(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Browser ini belum mendukung input suara mikrofon');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      setIsListeningVoice(true);
      showToast('Silakan bicara sekarang (Bahasa Indonesia)...');

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() || '';
        setIsListeningVoice(false);
        if (transcript) {
          setInputText(transcript);
          void handleSubmit(transcript);
        } else {
          showToast('Suara tidak terdengar jelas, silakan coba lagi');
        }
      };

      recognition.onerror = () => {
        setIsListeningVoice(false);
        showToast('Gagal mengakses mikrofon. Pastikan izin mikrofon aktif.');
      };

      recognition.onend = () => {
        setIsListeningVoice(false);
      };

      recognition.start();
    } catch (_) {
      setIsListeningVoice(false);
      showToast('Tidak dapat memulai perekaman suara');
    }
  };

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    showToast('Gemini Vision AI sedang membaca struk...');
    try {
      const { base64, mimeType } = await compressImageToBase64(file);
      const res = await fetch('/api/ai/receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          todayYMD: todayYMD || getTodayYMD(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal membaca struk');
      }

      const receipt = data.receipt;
      const items: ParsedItem[] = (receipt.items || []).map(
        (item: { name: string; price: number; category: string }) => ({
          date: receipt.date,
          type: 'expense' as const,
          amount: item.price,
          category: item.category,
          note: `${receipt.merchant}: ${item.name}`,
          source: 'ai_receipt' as const,
          needs_review: item.price <= 0,
        })
      );

      setPreviewItems(items);
      setPreviewWarnings([
        `Berhasil membaca struk ${receipt.merchant} (${items.length} item).`,
        ...(receipt.warnings || []),
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memindai struk';
      showToast(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveConfirmed = (items: ParsedItem[]) => {
    addTransactions(items);
    setPreviewItems(null);
    setInputText('');
  };

  return (
    <div className="rounded-3xl p-4 sm:p-5 neu-card space-y-3 transition-all w-full min-w-0 overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg neu-button flex items-center justify-center text-orange-600 dark:text-orange-400">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-extrabold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Catat Cepat (AI)
          </span>
        </div>
        <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-semibold">
          Gemini AI • Struk
        </span>
      </div>

      {/* Sunken Input Box */}
      <div className="relative flex items-center gap-2 rounded-2xl neu-sunken p-1.5 pl-3 focus-within:ring-2 focus-within:ring-orange-500/40 transition-all">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder="Ketik mis. makan siang 25rb, bensin 50rb..."
          className="flex-1 min-w-0 text-xs sm:text-sm bg-transparent py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none font-medium"
        />

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isProcessing || !inputText.trim()}
          className="w-9 h-9 rounded-xl neu-primary-btn disabled:opacity-40 flex items-center justify-center shrink-0 transition"
          title="Kirim ke AI"
        >
          {isProcessing ? (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Action Buttons: Voice & Receipt (Balanced 2-Column Grid) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleVoiceInput}
          disabled={isProcessing}
          className={`flex items-center justify-center gap-2 text-xs font-bold py-2.5 px-3 rounded-xl transition-all active:scale-95 ${
            isListeningVoice
              ? 'neu-sunken text-orange-600 animate-pulse'
              : 'neu-button text-neutral-700 dark:text-neutral-200'
          }`}
          title="Rekam suara dengan mikrofon"
        >
          <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
          <span>{isListeningVoice ? 'Mendengarkan...' : 'Suara'}</span>
        </button>

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => receiptInputRef.current?.click()}
          className="flex items-center justify-center gap-2 text-xs font-bold py-2.5 px-3 rounded-xl neu-button text-neutral-700 dark:text-neutral-200 active:scale-95 transition-all"
          title="Foto atau unggah struk belanja"
        >
          <Camera className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
          <span>Scan Struk</span>
        </button>

        <input
          ref={receiptInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void handleReceiptFileChange(e)}
        />
      </div>

      {/* Preview modal if items ready */}
      {previewItems && (
        <PreviewCards
          items={previewItems}
          warnings={previewWarnings}
          onSave={handleSaveConfirmed}
          onCancel={() => setPreviewItems(null)}
        />
      )}
    </div>
  );
}
