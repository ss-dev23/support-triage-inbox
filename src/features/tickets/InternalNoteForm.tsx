import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const internalNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Please enter an internal note before submitting.")
    .max(2000, "Internal note must be 2,000 characters or fewer."),
});

type InternalNoteFormValues = z.infer<typeof internalNoteSchema>;

interface InternalNoteFormProps {
  readonly isPending: boolean;
  readonly onSubmitNote: (note: string) => Promise<boolean>;
}

export function InternalNoteForm({
  isPending,
  onSubmitNote,
}: InternalNoteFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InternalNoteFormValues>({
    resolver: zodResolver(internalNoteSchema),
    defaultValues: {
      note: "",
    },
  });

  const disabled = isPending || isSubmitting;

  const onValidSubmit = async (values: InternalNoteFormValues) => {
    const succeeded = await onSubmitNote(values.note);
    if (succeeded) {
      reset();
    }
  };

  const errorMessage = errors.note?.message;

  return (
    <section
      aria-labelledby="internal-note-heading"
      className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2
        id="internal-note-heading"
        className="text-base font-semibold text-slate-900"
      >
        Add Internal Note
      </h2>
      <p id="internal-note-help" className="mt-1 text-xs text-slate-600">
        Internal notes are visible to support agents only and are not sent to
        the customer.
      </p>

      <form
        onSubmit={(event) => {
          void handleSubmit(onValidSubmit)(event);
        }}
        noValidate
        className="mt-4 space-y-3"
      >
        <div>
          <label
            htmlFor="internal-note-textarea"
            className="block text-sm font-medium text-slate-700"
          >
            Note
          </label>
          <textarea
            id="internal-note-textarea"
            rows={4}
            placeholder="Document investigation findings, escalation context, or handoff steps..."
            aria-invalid={errorMessage ? "true" : "false"}
            aria-describedby={
              errorMessage ? "internal-note-error" : "internal-note-help"
            }
            disabled={disabled}
            {...register("note")}
            className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors disabled:bg-slate-50 disabled:text-slate-500 ${
              errorMessage
                ? "border-red-500 focus:border-red-600"
                : "border-slate-300 focus:border-blue-600"
            }`}
          />
          {errorMessage ? (
            <p
              id="internal-note-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-red-600"
            >
              {errorMessage}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={disabled}
            className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {disabled ? "Saving Note..." : "Add Internal Note"}
          </button>
        </div>
      </form>
    </section>
  );
}
