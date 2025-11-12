import React, { useState, useCallback } from 'react';
import { renovateImage } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, LoadingSpinner, BuildingIcon, SparklesIcon, DownloadIcon, FolderIcon, PaintBrushIcon, UndoIcon } from './components/Icons';

const styleCategories = {
  architectural: [
    {
      name: 'Contemporâneo',
      prompt: "Transforme a imagem arquitetônica, pegando um prédio dilapidado, antigo ou desatualizado e renovando-o em um espaço moderno, esteticamente agradável e funcional. Enfatize um design limpo e contemporâneo, respeitando o caráter da estrutura original quando apropriado. Considere atualizar materiais, adicionar ou melhorar o paisagismo, a iluminação e criar uma atmosfera mais convidativa."
    },
    {
      name: 'Moderno',
      prompt: "Renove este edifício com um design 'Moderno'. Foque em linhas limpas, minimalismo e funcionalidade. Use materiais como vidro, aço e concreto, e incorpore grandes janelas para maximizar a luz natural, criando uma estética elegante e descomplicada."
    },
    {
      name: 'Industrial',
      prompt: "Renove este edifício com um estilo Industrial. Enfatize materiais brutos e inacabados como tijolos expostos, vigas de aço e pisos de concreto. Apresente espaços grandes e abertos, janelas superdimensionadas e uma estética utilitária. O design deve misturar funcionalidade com uma sensação crua, ousada e espaçosa, celebrando os elementos estruturais do edifício."
    },
    {
      name: 'Minimalista',
      prompt: "Redesenhe este edifício com uma filosofia Minimalista. Reduza-o aos seus elementos essenciais, focando em linhas limpas, formas simples e uma paleta de cores neutras. Enfatize espaços abertos, luz natural e materiais de alta qualidade e sem adornos. O design final deve ser sereno, organizado e elegantemente simples."
    },
    {
        name: 'Rústico',
        prompt: "Transforme este edifício com uma abordagem Rústica. Utilize materiais naturais como madeira não tratada e pedra bruta. Foque em criar uma atmosfera acolhedora e campestre, com texturas ricas e uma aparência que valoriza a imperfeição natural dos materiais."
    },
    {
        name: 'Art Deco',
        prompt: "Revitalize este edifício no estilo Art Deco. Introduza padrões geométricos ousados, formas simétricas e ornamentação luxuosa. Use materiais como estuque, terracota e vidro decorativo. Enfatize linhas verticais e uma sensação de luxo e modernidade que remete às décadas de 1920 e 30."
    },
  ],
  interior: [
    {
      name: 'Mid-Century Modern',
      prompt: 'Redesenhe o interior deste espaço em um estilo Mid-Century Modern. Enfatize linhas limpas, curvas orgânicas e uma conexão com a natureza através de grandes janelas. Use peças de mobiliário icônicas, tons de madeira quente como teca e uma paleta de cores com verdes terrosos, laranjas e marrons ao lado de fundos neutros.'
    },
    {
      name: 'Boêmio',
      prompt: 'Transforme este interior em um paraíso Boêmio. Foque em uma vibe descontraída, eclética e de espírito livre. Sobreponha texturas com tapetes coloridos, tapeçarias e uma abundância de almofadas. Incorpore elementos naturais e rústicos como móveis de vime, macramê e várias plantas. Crie uma atmosfera aconchegante, pessoal e artística.'
    },
    {
      name: 'Escandinavo',
      prompt: 'Renove este espaço interior com uma filosofia de design escandinava (hygge). Priorize a simplicidade, o minimalismo e a funcionalidade. Use uma paleta de cores claras e neutras (brancos, cinzas, azuis suaves), pisos e móveis de madeira natural e têxteis aconchegantes. Maximize a luz natural e mantenha um visual limpo e organizado para um ambiente sereno e calmante.'
    },
    {
      name: 'Farmhouse Moderno',
      prompt: 'Crie um interior Moderno de Fazenda. Misture o charme rústico com um design limpo e contemporâneo. Apresente elementos como paredes de shiplap, vigas de madeira expostas e um esquema de cores neutras. Combine móveis confortáveis e práticos com detalhes modernos e iluminação de inspiração industrial. O espaço deve parecer quente, convidativo e estiloso sem esforço.'
    },
    {
        name: 'Industrial',
        prompt: 'Redesenhe este interior com um estilo Industrial. Exponha elementos estruturais como tubulações e tijolos. Use uma paleta de cores neutras com metal, concreto aparente e madeira recuperada. A mobília deve ser robusta e funcional, com iluminação de estilo de fábrica para completar a estética.'
    },
    {
        name: 'Minimalista',
        prompt: 'Transforme este interior com um design Minimalista. Siga o princípio de "menos é mais", com espaços abertos, cores neutras e poucos móveis. Cada peça deve ser funcional e intencional, criando um ambiente calmo, organizado e sem excessos.'
    },
  ]
};

type StyleCategory = keyof typeof styleCategories;

interface Renovation {
  id: number;
  originalUrl: string;
  renovatedUrl: string;
  prompt: string;
}

export default function App() {
  const [originalImage, setOriginalImage] = useState<{ url: string; file: File } | null>(null);
  const [renovations, setRenovations] = useState<Renovation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<StyleCategory>('architectural');
  const [selectedStyle, setSelectedStyle] = useState<string>(styleCategories.architectural[0].name);
  const [prompt, setPrompt] = useState<string>(styleCategories.architectural[0].prompt);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setOriginalImage({
        url: URL.createObjectURL(file),
        file,
      });
      setError(null);
    } else {
      setError("Por favor, selecione um arquivo de imagem válido.");
    }
  };
  
  const handleCategoryChange = (category: StyleCategory) => {
    setSelectedCategory(category);
    const newStyle = styleCategories[category][0];
    setSelectedStyle(newStyle.name);
    setPrompt(newStyle.prompt);
  };
  
  const handleStyleChange = (style: {name: string, prompt: string}) => {
    setSelectedStyle(style.name);
    setPrompt(style.prompt);
  };

  const handleRenovate = useCallback(async () => {
    if (!originalImage) {
      setError("Por favor, envie uma imagem primeiro.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const base64Data = await fileToBase64(originalImage.file);
      const renovatedB64 = await renovateImage(base64Data, originalImage.file.type, prompt);
      
      const newRenovation: Renovation = {
        id: Date.now(),
        originalUrl: originalImage.url,
        renovatedUrl: `data:image/png;base64,${renovatedB64}`,
        prompt: prompt,
      };

      setRenovations(prev => [newRenovation, ...prev]);

    } catch (err) {
      console.error(err);
      setError("Falha ao renovar a imagem. Verifique a chave da API e tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt]);

  const handleDownload = (renovation: Renovation) => {
    const link = document.createElement('a');
    link.href = renovation.renovatedUrl;
    link.download = `renovacao-${renovation.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleUndo = () => {
    if (renovations.length > 0) {
      setRenovations(prev => prev.slice(1));
    }
  };

  const ImageUploadArea = () => (
    <div className="w-full">
      <label htmlFor="image-upload" className="cursor-pointer">
        <div className={`relative w-full aspect-video border-2 border-dashed rounded-lg flex flex-col justify-center items-center transition-colors duration-300 ${originalImage ? 'border-blue-400' : 'border-gray-300 hover:border-blue-400 bg-gray-100'}`}>
          {originalImage ? (
            <img src={originalImage.url} alt="Original building" className="object-contain h-full w-full rounded-lg" />
          ) : (
            <div className="text-center text-gray-500">
              <UploadIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 font-semibold">Clique para enviar uma imagem</p>
              <p className="text-sm">PNG, JPG, WEBP, etc.</p>
            </div>
          )}
        </div>
      </label>
      <input id="image-upload" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
    </div>
  );

  const ProjectGallery = () => (
    <div className="w-full h-full flex flex-col">
      {isLoading && (
        <div className="absolute inset-0 bg-white/90 flex flex-col justify-center items-center z-10 rounded-lg">
          <LoadingSpinner className="h-12 w-12 text-gray-800" />
          <p className="mt-4 text-lg font-medium text-gray-700">Renovando sua arquitetura...</p>
          <p className="text-sm text-gray-500">Isso pode levar um momento.</p>
        </div>
      )}
       {error && (
         <div className="m-auto text-center text-red-700 bg-red-50 p-6 rounded-lg border border-red-200">
            <h3 className="text-lg font-bold">Ocorreu um Erro</h3>
            <p>{error}</p>
        </div>
       )}
      {!isLoading && !error && renovations.length === 0 && (
         <div className="m-auto text-center text-gray-400">
            <BuildingIcon className="mx-auto h-16 w-16" />
            <p className="mt-4 text-lg font-medium">Seus designs renovados aparecerão aqui</p>
            <p className="text-sm">Envie uma imagem e clique em "Renovar" para começar.</p>
        </div>
      )}

      {!error && renovations.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4 overflow-y-auto pr-2">
            {renovations.map((reno) => (
                <div key={reno.id} className="group relative rounded-lg overflow-hidden border border-gray-200">
                    <img src={reno.renovatedUrl} alt={`Renovação ${reno.id}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-white/95 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                        <p className="text-gray-700 text-xs line-clamp-3 mb-2" title={reno.prompt}>{reno.prompt}</p>
                        <button
                            onClick={() => handleDownload(reno)}
                            className="w-full flex items-center justify-center py-2 px-4 text-sm font-bold text-white bg-gray-800 rounded-md hover:bg-gray-700 transition-colors"
                        >
                            <DownloadIcon className="h-5 w-5 mr-2" />
                            Baixar
                        </button>
                    </div>
                </div>
            ))}
        </div>
      )}
    </div>
  );
  
  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8">
      <header className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900">
          Renovador Arquitetônico AI
        </h1>
        <p className="mt-2 text-gray-600 max-w-2xl mx-auto">
          Dê nova vida a edifícios antigos. Envie uma imagem e deixe a IA visualizar seu potencial moderno.
        </p>
      </header>

      <main className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg border border-gray-200 flex flex-col space-y-6">
          <h2 className="text-xl font-semibold text-gray-700 border-b border-gray-200 pb-3">1. Enviar Imagem</h2>
          <ImageUploadArea />
          
          <h2 className="text-xl font-semibold text-gray-700 border-b border-gray-200 pb-3">2. Prompt de Renovação</h2>
          <div>
            <div className="flex items-center mb-4">
               <PaintBrushIcon className="h-6 w-6 mr-3 text-gray-500" />
               <h3 className="text-base font-medium text-gray-600">Escolha uma Categoria</h3>
            </div>
            <div className="flex bg-gray-100 border border-gray-200 rounded-lg p-1 w-full md:w-auto mb-4">
              <button
                onClick={() => handleCategoryChange('architectural')}
                className={`w-1/2 px-4 py-2 text-sm font-semibold rounded-md transition-colors ${selectedCategory === 'architectural' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
              >
                Estilos Arquitetônicos
              </button>
              <button
                onClick={() => handleCategoryChange('interior')}
                className={`w-1/2 px-4 py-2 text-sm font-semibold rounded-md transition-colors ${selectedCategory === 'interior' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
              >
                Design de Interiores
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
                {styleCategories[selectedCategory].map((style) => (
                    <button
                        key={style.name}
                        onClick={() => handleStyleChange(style)}
                        className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                            selectedStyle === style.name
                                ? 'bg-gray-800 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        {style.name}
                    </button>
                ))}
            </div>
          </div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full h-40 p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="Descreva a transformação desejada..."
          />
          
          <button
            onClick={handleRenovate}
            disabled={!originalImage || isLoading}
            className="w-full flex items-center justify-center py-3 px-6 text-base font-semibold text-white bg-gray-800 rounded-lg hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <>
                <LoadingSpinner className="h-5 w-5 mr-3" />
                Processando...
              </>
            ) : (
              <>
                <SparklesIcon className="h-5 w-5 mr-3" />
                Renovar
              </>
            )}
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200 flex flex-col">
            <div className="border-b border-gray-200 pb-3 mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-700 flex items-center">
                <FolderIcon className="h-6 w-6 mr-3 text-gray-500" />
                Pasta do Projeto
              </h2>
              <button
                onClick={handleUndo}
                disabled={renovations.length === 0}
                className="flex items-center px-3 py-1.5 text-sm font-semibold text-gray-500 rounded-md hover:bg-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                title="Desfazer última renovação"
              >
                <UndoIcon className="h-5 w-5 mr-2" />
                Desfazer
              </button>
            </div>
            <div className="flex-grow relative">
                <ProjectGallery />
            </div>
        </div>
      </main>

      <footer className="text-center py-4 mt-12">
        <p className="text-gray-400 text-sm">by Hugo Lopes</p>
      </footer>
    </div>
  );
}