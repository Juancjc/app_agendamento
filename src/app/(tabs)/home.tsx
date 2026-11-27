import { HomeCliente } from '@/components/home/home-cliente';
import { HomeEspecialista } from '@/components/home/home-especialista';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';

// A mesma aba Início, com uma tela diferente para cada tipo de conta
export default function HomeScreen() {
  const { perfil } = usePerfilLogado();

  return perfil?.tipo === 'especialista' ? <HomeEspecialista /> : <HomeCliente />;
}
