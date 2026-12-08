export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-char p-8 text-center text-paper">
      <h1 className="font-display text-6xl uppercase sm:text-8xl">
        Chapa <span className="text-mustard">47</span>
      </h1>
      <p className="max-w-md text-lg">Amassado na chapa. Montado do seu jeito.</p>
      <p className="font-mono text-ketchup">R$ 29,00</p>
      <p className="font-hand text-3xl text-pickle">o mais pedido!</p>
    </main>
  );
}
