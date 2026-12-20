import { ButtonApp, ButtonAppVariant } from '../../../components/ButtonApp/ButtonApp'
import { ModalChildren } from '../../../components/Modal/ModalChildren'
import { ProgressApp } from '../../../components/ProgressApp/ProgressApp'
import { StackApp } from '../../../components/StackApp/StackApp'
import { TextApp, TextAppColor } from '../../../components/TextApp/TextApp'
import { useThemeApp } from '../../../hook/useThemeApp'
import type { PedidoCopiaResumo } from '../../../types/PedidoTypes'
import { formatarDataHoraUtcLocal } from '../../../utils/dateUtils'
import { formatMoney, formatNumber } from '../../../utils/moneyUtils'
import { PedidoRepetirAcao } from './pedidoRepetirAcao'

type PedidoRepetirModalProps = {
  carregandoPrevia: boolean
  confirmando: boolean
  numero: number
  onClose: () => void
  onConfirmar: () => void
  onTentarNovamente: () => void
  resumo?: PedidoCopiaResumo
}

export function PedidoRepetirModal({
  carregandoPrevia,
  confirmando,
  numero,
  onClose,
  onConfirmar,
  onTentarNovamente,
  resumo,
}: PedidoRepetirModalProps) {
  const { cores } = useThemeApp()
  const podeFechar = !carregandoPrevia && !confirmando

  return (
    <ModalChildren
      close={podeFechar ? onClose : undefined}
      footerChildren={
        <StackApp direction="row" spacing={1}>
          <ButtonApp disabled={!podeFechar} onClick={onClose} variant={ButtonAppVariant.Outlined}>
            Cancelar
          </ButtonApp>
          <ButtonApp
            disabled={!resumo || carregandoPrevia}
            loading={confirmando}
            onClick={onConfirmar}
          >
            Confirmar repetição
          </ButtonApp>
        </StackApp>
      }
      fullWidth
      maxWidth="sm"
      open
      titulo={`${PedidoRepetirAcao.Label} #${numero}`}
    >
      {carregandoPrevia ? (
        <StackApp spacing={1}>
          <TextApp>Carregando prévia do pedido...</TextApp>
          <ProgressApp aria-label="Carregando prévia do pedido" />
        </StackApp>
      ) : resumo ? (
        <StackApp spacing={1}>
          <TextApp color={TextAppColor.Secondary}>Dados do pedido original</TextApp>
          <TextApp>Cliente: {resumo.usuarioNome || '—'}</TextApp>
          <TextApp>Cadastro: {formatarDataHoraUtcLocal(resumo.dataDeCadastro)}</TextApp>
          <TextApp>Quantidade de itens: {formatNumber(resumo.quantidadeDeItens)}</TextApp>
          <TextApp color={cores.success}>Valor total: {formatMoney(resumo.valorTotal)}</TextApp>
        </StackApp>
      ) : (
        <StackApp spacing={1} sx={{ alignItems: 'flex-start' }}>
          <TextApp>Não foi possível carregar a prévia do pedido.</TextApp>
          <ButtonApp onClick={onTentarNovamente} variant={ButtonAppVariant.Outlined}>
            Tentar novamente
          </ButtonApp>
        </StackApp>
      )}
    </ModalChildren>
  )
}
